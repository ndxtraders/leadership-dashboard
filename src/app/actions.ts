"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  organizations,
  users,
  memberships,
  kpis,
  kpiEntries,
  priorities,
  priorityMilestones,
  checkIns,
  blockers,
  actionItems,
  syncSessions,
} from "@/db/schema";
import { requireOrgSession, setSessionCookie } from "@/lib/auth";
import {
  assertSameTenant,
  convertBlockerToActionPayload,
  INDUSTRY_TEMPLATES,
} from "@/lib/domain.mjs";
import { sendEmail } from "@/lib/email";

const KpiEntrySchema = z.object({
  kpiId: z.string().uuid(),
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  value: z.number(),
});

export async function upsertKpiEntryAction(input: z.infer<typeof KpiEntrySchema>) {
  const session = await requireOrgSession();
  const parsed = KpiEntrySchema.parse(input);
  const db = getDb();

  const [kpi] = await db
    .select({ id: kpis.id, organizationId: kpis.organizationId })
    .from(kpis)
    .where(eq(kpis.id, parsed.kpiId))
    .limit(1);

  if (!kpi) throw new Error("KPI not found");
  assertSameTenant(kpi.organizationId, session.orgId, "KPI");

  await db
    .insert(kpiEntries)
    .values({
      organizationId: session.orgId,
      kpiId: parsed.kpiId,
      weekStartDate: parsed.weekStartDate,
      value: String(parsed.value),
      updatedById: session.userId,
    })
    .onConflictDoUpdate({
      target: [kpiEntries.kpiId, kpiEntries.weekStartDate],
      set: {
        value: String(parsed.value),
        updatedById: session.userId,
        updatedAt: new Date(),
      },
    });

  revalidatePath("/");
  return { ok: true };
}

export async function toggleMilestoneAction(milestoneId: string, isDone: boolean) {
  const session = await requireOrgSession();
  const db = getDb();
  const [ms] = await db
    .select({ id: priorityMilestones.id, organizationId: priorityMilestones.organizationId })
    .from(priorityMilestones)
    .where(eq(priorityMilestones.id, milestoneId))
    .limit(1);

  if (!ms) throw new Error("Milestone not found");
  assertSameTenant(ms.organizationId, session.orgId, "Milestone");

  await db
    .update(priorityMilestones)
    .set({ isDone })
    .where(
      and(
        eq(priorityMilestones.id, milestoneId),
        eq(priorityMilestones.organizationId, session.orgId)
      )
    );

  revalidatePath("/");
  return { ok: true };
}

export async function addMilestoneAction(priorityId: string, title: string) {
  const session = await requireOrgSession();
  const cleanTitle = title.trim();
  if (!cleanTitle) throw new Error("Milestone title is required");
  const db = getDb();

  const [pri] = await db
    .select({ id: priorities.id, organizationId: priorities.organizationId })
    .from(priorities)
    .where(eq(priorities.id, priorityId))
    .limit(1);

  if (!pri) throw new Error("Priority not found");
  assertSameTenant(pri.organizationId, session.orgId, "Priority");

  const [created] = await db
    .insert(priorityMilestones)
    .values({
      organizationId: session.orgId,
      priorityId,
      title: cleanTitle,
      dueDate: "",
      isDone: false,
      sortOrder: 99,
    })
    .returning({ id: priorityMilestones.id });

  revalidatePath("/");
  return { ok: true, id: created.id };
}

export async function updatePriorityHealthAction(
  priorityId: string,
  health: "green" | "yellow" | "red" | "done",
  statusNote?: string
) {
  const session = await requireOrgSession();
  const db = getDb();
  const [pri] = await db
    .select({ id: priorities.id, organizationId: priorities.organizationId })
    .from(priorities)
    .where(eq(priorities.id, priorityId))
    .limit(1);

  if (!pri) throw new Error("Priority not found");
  assertSameTenant(pri.organizationId, session.orgId, "Priority");

  await db
    .update(priorities)
    .set({
      health,
      ...(statusNote !== undefined ? { statusNote } : {}),
      updatedAt: new Date(),
    })
    .where(
      and(eq(priorities.id, priorityId), eq(priorities.organizationId, session.orgId))
    );

  revalidatePath("/");
  return { ok: true };
}

export async function createBlockerAction(input: {
  title: string;
  category?: string;
  priority?: "high" | "normal";
  notes?: string;
}) {
  const session = await requireOrgSession();
  const cleanTitle = input.title.trim();
  if (!cleanTitle) throw new Error("Blocker title is required");
  const db = getDb();

  const [created] = await db
    .insert(blockers)
    .values({
      organizationId: session.orgId,
      raisedById: session.userId,
      title: cleanTitle,
      category: input.category || "Team",
      priority: input.priority || "high",
      notes: input.notes || "",
      status: "open",
    })
    .returning({ id: blockers.id });

  revalidatePath("/");
  return { ok: true, id: created.id };
}

export async function solveBlockerAction(input: {
  blockerId: string;
  decisionSummary: string;
  createAction: boolean;
  actionTitle?: string;
  actionOwnerId?: string;
  dueDate?: string;
}) {
  const session = await requireOrgSession();
  const db = getDb();
  const [blk] = await db
    .select()
    .from(blockers)
    .where(eq(blockers.id, input.blockerId))
    .limit(1);

  if (!blk) throw new Error("Blocker not found");
  assertSameTenant(blk.organizationId, session.orgId, "Blocker");

  if (input.createAction && input.actionTitle?.trim()) {
    const payload = convertBlockerToActionPayload({
      organizationId: session.orgId,
      blocker: blk,
      decisionSummary: input.decisionSummary,
      actionTitle: input.actionTitle,
      actionOwnerId: input.actionOwnerId,
      dueDate: input.dueDate,
    });

    await db
      .update(blockers)
      .set({
        status: payload.blockerUpdate.status,
        decisionSummary: payload.blockerUpdate.decisionSummary,
        solvedAt: new Date(),
      })
      .where(and(eq(blockers.id, blk.id), eq(blockers.organizationId, session.orgId)));

    await db.insert(actionItems).values(payload.actionInsert);
  } else {
    await db
      .update(blockers)
      .set({
        status: "solved",
        decisionSummary: input.decisionSummary.trim() || "Resolved in weekly sync.",
        solvedAt: new Date(),
      })
      .where(and(eq(blockers.id, blk.id), eq(blockers.organizationId, session.orgId)));
  }

  revalidatePath("/");
  return { ok: true };
}

export async function toggleActionItemAction(actionId: string, isDone: boolean) {
  const session = await requireOrgSession();
  const db = getDb();
  const [act] = await db
    .select({ id: actionItems.id, organizationId: actionItems.organizationId })
    .from(actionItems)
    .where(eq(actionItems.id, actionId))
    .limit(1);

  if (!act) throw new Error("Action item not found");
  assertSameTenant(act.organizationId, session.orgId, "Action item");

  await db
    .update(actionItems)
    .set({ isDone, completedAt: isDone ? new Date() : null })
    .where(
      and(eq(actionItems.id, actionId), eq(actionItems.organizationId, session.orgId))
    );

  revalidatePath("/");
  return { ok: true };
}

export async function submitMondayCheckInAction(input: {
  weekStartDate: string;
  kpiUpdates: { kpiId: string; value: number }[];
  blockerTitle?: string;
  digestSummary?: string;
}) {
  const session = await requireOrgSession();
  const db = getDb();

  for (const upd of input.kpiUpdates) {
    const [kpi] = await db
      .select({ id: kpis.id, organizationId: kpis.organizationId })
      .from(kpis)
      .where(eq(kpis.id, upd.kpiId))
      .limit(1);
    if (!kpi) continue;
    assertSameTenant(kpi.organizationId, session.orgId, "KPI");

    await db
      .insert(kpiEntries)
      .values({
        organizationId: session.orgId,
        kpiId: upd.kpiId,
        weekStartDate: input.weekStartDate,
        value: String(upd.value),
        updatedById: session.userId,
      })
      .onConflictDoUpdate({
        target: [kpiEntries.kpiId, kpiEntries.weekStartDate],
        set: {
          value: String(upd.value),
          updatedById: session.userId,
          updatedAt: new Date(),
        },
      });
  }

  if (input.blockerTitle && input.blockerTitle.trim()) {
    await db.insert(blockers).values({
      organizationId: session.orgId,
      raisedById: session.userId,
      title: input.blockerTitle.trim(),
      category: "Check-In",
      priority: "high",
      notes: `Submitted by ${session.fullName} during weekly check-in.`,
      status: "open",
    });
  }

  await db
    .insert(checkIns)
    .values({
      organizationId: session.orgId,
      userId: session.userId,
      weekStartDate: input.weekStartDate,
      digestSummary: input.digestSummary || "Weekly check-in completed.",
    })
    .onConflictDoUpdate({
      target: [checkIns.organizationId, checkIns.userId, checkIns.weekStartDate],
      set: {
        digestSummary: input.digestSummary || "Weekly check-in completed.",
        submittedAt: new Date(),
      },
    });

  revalidatePath("/");
  return { ok: true };
}

export async function completeOnboardingAction(input: {
  companyName: string;
  templateId: string;
  syncDay: string;
  syncTime: string;
  leaders: { name: string; role: string; email: string }[];
}) {
  const session = await requireOrgSession();
  const db = getDb();
  const cleanName = input.companyName.trim() || "New Leadership Team";
  const slug = `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`;
  const tplKey = input.templateId as keyof typeof INDUSTRY_TEMPLATES;
  const tpl = INDUSTRY_TEMPLATES[tplKey] || INDUSTRY_TEMPLATES.blank;

  const [org] = await db
    .insert(organizations)
    .values({
      name: cleanName,
      slug,
      industryTemplate: tpl.label,
      syncDay: input.syncDay || "Tuesdays",
      syncTime: input.syncTime || "9:00 AM",
    })
    .returning();

  // Add current user as Owner
  await db.insert(memberships).values({
    userId: session.userId,
    organizationId: org.id,
    role: "owner",
    jobTitle: "Owner",
    joinedAt: new Date(),
  });

  const memberIds: string[] = [session.userId];
  const palette = [
    "bg-indigo-600 text-white",
    "bg-sky-600 text-white",
    "bg-emerald-600 text-white",
    "bg-amber-600 text-white",
    "bg-rose-600 text-white",
    "bg-violet-600 text-white",
  ];

  for (let i = 0; i < input.leaders.length; i++) {
    const l = input.leaders[i];
    const email = l.email.trim().toLowerCase();
    if (!email || email === session.email.toLowerCase()) continue;

    let [existingUser] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!existingUser) {
      [existingUser] = await db
        .insert(users)
        .values({
          email,
          fullName: l.name.trim() || email.split("@")[0],
          avatarColor: palette[i % palette.length],
        })
        .returning();
    }

    await db
      .insert(memberships)
      .values({
        userId: existingUser.id,
        organizationId: org.id,
        role: "leader",
        jobTitle: l.role.trim() || "Leader",
      })
      .onConflictDoNothing();

    memberIds.push(existingUser.id);

    await sendEmail({
      to: email,
      subject: `You're invited to ${cleanName} on WeeklyRhythm`,
      text: `Hi ${l.name.trim() || "there"},\n\n${session.fullName} invited you to the ${cleanName} Leadership Dashboard.\nSign in anytime (no password needed): ${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login`,
    });
  }

  for (let i = 0; i < tpl.kpis.length; i++) {
    const k = tpl.kpis[i];
    await db.insert(kpis).values({
      organizationId: org.id,
      ownerId: memberIds[i % memberIds.length],
      name: k.name,
      unitType: k.unitType,
      targetValue: String(k.targetValue),
      rule: k.rule,
      sortOrder: i,
    });
  }

  await setSessionCookie(session.userId, org.id);
  revalidatePath("/");
  return { ok: true, organizationId: org.id };
}

export async function switchOrganizationAction(targetOrgId: string) {
  const session = await requireOrgSession();
  const db = getDb();
  const [member] = await db
    .select({ organizationId: memberships.organizationId })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, session.userId),
        eq(memberships.organizationId, targetOrgId)
      )
    )
    .limit(1);

  if (!member) throw new Error("Forbidden: You do not belong to that organization.");
  await setSessionCookie(session.userId, targetOrgId);
  revalidatePath("/");
  return { ok: true };
}

export async function saveSyncSessionAction(input: {
  meetingDate: string;
  attendeeIds: string[];
  durationMinutes: number;
  recapMarkdown: string;
}) {
  const session = await requireOrgSession();
  const db = getDb();
  await db.insert(syncSessions).values({
    organizationId: session.orgId,
    meetingDate: input.meetingDate,
    attendeeIds: input.attendeeIds,
    durationMinutes: input.durationMinutes,
    recapMarkdown: input.recapMarkdown,
  });
  revalidatePath("/");
  return { ok: true };
}
