import { NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { magicLinks, users, memberships, organizations } from "@/db/schema";
import { hashToken, setSessionCookie } from "@/lib/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawTokenParam = url.searchParams.get("token");
  // Strip accidental trailing \n, quotes, or whitespace when copied from server logs
  const rawToken = rawTokenParam?.trim().replace(/[^A-Za-z0-9_-].*$/, "") || "";

  if (!isDatabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?error=db_not_configured", url.origin));
  }

  if (!rawToken) {
    return NextResponse.redirect(new URL("/login?error=missing_token", url.origin));
  }

  const db = getDb();
  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const [link] = await db
    .select()
    .from(magicLinks)
    .where(
      and(
        eq(magicLinks.tokenHash, tokenHash),
        isNull(magicLinks.consumedAt),
        gt(magicLinks.expiresAt, now)
      )
    )
    .limit(1);

  if (!link) {
    return NextResponse.redirect(new URL("/login?error=invalid_or_expired", url.origin));
  }

  await db
    .update(magicLinks)
    .set({ consumedAt: now })
    .where(eq(magicLinks.id, link.id));

  const email = link.email.trim().toLowerCase();
  let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (!user) {
    const fallbackName = email
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    [user] = await db
      .insert(users)
      .values({
        email,
        fullName: fallbackName || "Business Owner",
        avatarColor: "bg-slate-900 text-white",
      })
      .returning();
  }

  // Find an existing organization membership, or create a clean starter workspace for brand-new signups
  const existingMemberships = await db
    .select({ organizationId: memberships.organizationId })
    .from(memberships)
    .where(eq(memberships.userId, user.id))
    .limit(1);

  let activeOrgId = link.organizationId || existingMemberships[0]?.organizationId;

  if (!activeOrgId) {
    const slug = `team-${Date.now().toString(36)}`;
    const [newOrg] = await db
      .insert(organizations)
      .values({
        name: `${user.fullName}'s Company`,
        slug,
        industryTemplate: "Custom",
        syncDay: "Tuesdays",
        syncTime: "9:00 AM",
      })
      .returning();

    await db.insert(memberships).values({
      userId: user.id,
      organizationId: newOrg.id,
      role: "owner",
      jobTitle: "Owner",
      joinedAt: now,
    });

    activeOrgId = newOrg.id;
  } else {
    // Mark joinedAt on first login for invited leaders
    await db
      .update(memberships)
      .set({ joinedAt: now })
      .where(
        and(
          eq(memberships.userId, user.id),
          eq(memberships.organizationId, activeOrgId),
          isNull(memberships.joinedAt)
        )
      );
  }

  await setSessionCookie(user.id, activeOrgId);
  return NextResponse.redirect(new URL("/", url.origin));
}
