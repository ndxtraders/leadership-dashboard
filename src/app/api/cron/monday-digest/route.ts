import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { organizations, memberships, users, priorities, blockers } from "@/db/schema";
import { sendEmail } from "@/lib/email";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "DATABASE_URL not configured" }, { status: 503 });
  }

  const db = getDb();
  const orgs = await db.select().from(organizations);
  let sentCount = 0;

  for (const org of orgs) {
    const owners = await db
      .select({ email: users.email, fullName: users.fullName })
      .from(memberships)
      .innerJoin(users, eq(memberships.userId, users.id))
      .where(and(eq(memberships.organizationId, org.id), eq(memberships.role, "owner")));

    const redPriorities = await db
      .select()
      .from(priorities)
      .where(and(eq(priorities.organizationId, org.id), eq(priorities.health, "red")));

    const openBlockers = await db
      .select()
      .from(blockers)
      .where(and(eq(blockers.organizationId, org.id), eq(blockers.status, "open")));

    for (const owner of owners) {
      await sendEmail({
        to: owner.email,
        subject: `${org.name} — Monday Leadership Health Digest`,
        text: [
          `Hi ${owner.fullName.split(" ")[0]},`,
          "",
          `Here is your 10-second Monday snapshot for ${org.name}:`,
          `- Stalled (Red) 90-Day Priorities: ${redPriorities.length}`,
          `- Open Blockers for Weekly Sync: ${openBlockers.length}`,
          "",
          `Open your dashboard: ${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}`,
        ].join("\n"),
      });
      sentCount += 1;
    }
  }

  return NextResponse.json({ ok: true, digestsSent: sentCount });
}
