import crypto from "crypto";
import { cookies } from "next/headers";
import { eq, and } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { memberships, users, organizations } from "@/db/schema";

const SESSION_COOKIE = "wr_session";

function getSecret() {
  return (
    process.env.SESSION_SECRET ||
    process.env.AUTH_SECRET ||
    "dev-insecure-secret-change-in-production"
  );
}

export interface SessionPayload {
  userId: string;
  orgId: string;
  exp: number;
}

export interface OrgSession {
  userId: string;
  email: string;
  fullName: string;
  orgId: string;
  orgName: string;
  role: string;
}

export function generateMagicToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function signSession(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 14, // 14 days
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string, orgId: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signSession({ userId, orgId }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getOptionalOrgSession(): Promise<OrgSession | null> {
  if (!isDatabaseConfigured()) return null;
  const cookieStore = await cookies();
  const payload = verifySession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!payload) return null;

  const db = getDb();
  const [row] = await db
    .select({
      userId: users.id,
      email: users.email,
      fullName: users.fullName,
      orgId: organizations.id,
      orgName: organizations.name,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
    .where(
      and(
        eq(memberships.userId, payload.userId),
        eq(memberships.organizationId, payload.orgId)
      )
    )
    .limit(1);

  return row ?? null;
}

export async function requireOrgSession(): Promise<OrgSession> {
  const session = await getOptionalOrgSession();
  if (!session) {
    throw new Error("Unauthorized: Please sign in.");
  }
  return session;
}
