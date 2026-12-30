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

// --- Full CRUD Actions for KPIs, 90-Day Priorities, 7-Day Actions, and Team Members ---

const KpiInputSchema = z.object({
  name: z.string().trim().min(1, "Metric name is required"),
  ownerId: z.string().uuid(),
  unitType: z.enum(["currency", "percent", "number"]),
  targetValue: z.number(),
  rule: z.enum(["gte", "lte"]),
});

export async function createKpiAction(input: z.infer<typeof KpiInputSchema>) {
  const session = await requireOrgSession();
  const parsed = KpiInputSchema.parse(input);
  const db = getDb();

  const [created] = await db
    .insert(kpis)
    .values({
      organizationId: session.orgId,
      ownerId: parsed.ownerId,
      name: parsed.name,
      unitType: parsed.unitType,
      targetValue: String(parsed.targetValue),
      rule: parsed.rule,
      sortOrder: 99,
      active: true,
    })
    .returning({ id: kpis.id });

  revalidatePath("/");
  return { ok: true, id: created.id };
}

export async function updateKpiAction(
  input: z.infer<typeof KpiInputSchema> & { kpiId: string }
) {
  const session = await requireOrgSession();
  const parsed = KpiInputSchema.parse(input);
  const db = getDb();

  const [existing] = await db
    .select({ id: kpis.id, organizationId: kpis.organizationId })
    .from(kpis)
    .where(eq(kpis.id, input.kpiId))
    .limit(1);

  if (!existing) throw new Error("KPI not found");
  assertSameTenant(existing.organizationId, session.orgId, "KPI");

  await db
    .update(kpis)
    .set({
      name: parsed.name,
      ownerId: parsed.ownerId,
      unitType: parsed.unitType,
      targetValue: String(parsed.targetValue),
      rule: parsed.rule,
    })
    .where(and(eq(kpis.id, input.kpiId), eq(kpis.organizationId, session.orgId)));

  revalidatePath("/");
  return { ok: true };
}

export async function deleteKpiAction(kpiId: string) {
  const session = await requireOrgSession();
  const db = getDb();

  const [existing] = await db
    .select({ id: kpis.id, organizationId: kpis.organizationId })
    .from(kpis)
    .where(eq(kpis.id, kpiId))
    .limit(1);

  if (!existing) throw new Error("KPI not found");
  assertSameTenant(existing.organizationId, session.orgId, "KPI");

  await db
    .update(kpis)
    .set({ active: false })
    .where(and(eq(kpis.id, kpiId), eq(kpis.organizationId, session.orgId)));

  revalidatePath("/");
  return { ok: true };
}

export async function createPriorityAction(input: {
  title: string;
  ownerId: string;
  themeName?: string;
  dueDate?: string;
  statusNote?: string;
  progressMode: "milestones" | "metric";
  currentValue?: number;
  targetValue?: number | null;
  unitLabel?: string;
  milestones?: string[];
}) {
  const session = await requireOrgSession();
  const cleanTitle = input.title.trim();
  if (!cleanTitle) throw new Error("Priority title is required");
  const db = getDb();

  const [created] = await db
    .insert(priorities)
    .values({
      organizationId: session.orgId,
      ownerId: input.ownerId || session.userId,
      themeName: input.themeName?.trim() || "Company Priorities",
      title: cleanTitle,
      dueDate: input.dueDate?.trim() || "Mar 31",
      health: "green",
      statusNote: input.statusNote?.trim() || "",
      progressMode: input.progressMode,
      currentValue: String(input.currentValue ?? 0),
      targetValue:
        input.progressMode === "metric" && input.targetValue !== null && input.targetValue !== undefined
          ? String(input.targetValue)
          : null,
      unitLabel: input.unitLabel?.trim() || "",
    })
    .returning({ id: priorities.id });

  const createdMilestones: { id: string; title: string; done: boolean }[] = [];
  if (input.progressMode === "milestones" && input.milestones?.length) {
    for (let i = 0; i < input.milestones.length; i++) {
      const mTitle = input.milestones[i].trim();
      if (!mTitle) continue;
      const [ms] = await db
        .insert(priorityMilestones)
        .values({
          organizationId: session.orgId,
          priorityId: created.id,
          title: mTitle,
          dueDate: "",
          isDone: false,
          sortOrder: i,
        })
        .returning({ id: priorityMilestones.id });
      createdMilestones.push({ id: ms.id, title: mTitle, done: false });
    }
  }

  revalidatePath("/");
  return { ok: true, id: created.id, milestones: createdMilestones };
}

export async function updatePriorityAction(input: {
  priorityId: string;
  title?: string;
  ownerId?: string;
  themeName?: string;
  dueDate?: string;
  health?: "green" | "yellow" | "red" | "done";
  statusNote?: string;
  progressMode?: "milestones" | "metric";
  currentValue?: number;
  targetValue?: number | null;
  unitLabel?: string;
}) {
  const session = await requireOrgSession();
  const db = getDb();

  const [existing] = await db
    .select({ id: priorities.id, organizationId: priorities.organizationId })
    .from(priorities)
    .where(eq(priorities.id, input.priorityId))
    .limit(1);

  if (!existing) throw new Error("Priority not found");
  assertSameTenant(existing.organizationId, session.orgId, "Priority");

  await db
    .update(priorities)
    .set({
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.ownerId !== undefined ? { ownerId: input.ownerId } : {}),
      ...(input.themeName !== undefined ? { themeName: input.themeName.trim() || "Company Priorities" } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate.trim() || "Mar 31" } : {}),
      ...(input.health !== undefined ? { health: input.health } : {}),
      ...(input.statusNote !== undefined ? { statusNote: input.statusNote } : {}),
      ...(input.progressMode !== undefined ? { progressMode: input.progressMode } : {}),
      ...(input.currentValue !== undefined ? { currentValue: String(input.currentValue) } : {}),
      ...(input.targetValue !== undefined
        ? { targetValue: input.targetValue === null ? null : String(input.targetValue) }
        : {}),
      ...(input.unitLabel !== undefined ? { unitLabel: input.unitLabel.trim() } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(priorities.id, input.priorityId), eq(priorities.organizationId, session.orgId)));

  revalidatePath("/");
  return { ok: true };
}

export async function deletePriorityAction(priorityId: string) {
  const session = await requireOrgSession();
  const db = getDb();

  const [existing] = await db
    .select({ id: priorities.id, organizationId: priorities.organizationId })
    .from(priorities)
    .where(eq(priorities.id, priorityId))
    .limit(1);

  if (!existing) throw new Error("Priority not found");
  assertSameTenant(existing.organizationId, session.orgId, "Priority");

  await db
    .delete(priorities)
    .where(and(eq(priorities.id, priorityId), eq(priorities.organizationId, session.orgId)));

  revalidatePath("/");
  return { ok: true };
}

export async function createActionItemAction(input: {
  title: string;
  ownerId: string;
  dueDate?: string;
}) {
  const session = await requireOrgSession();
  const cleanTitle = input.title.trim();
  if (!cleanTitle) throw new Error("Action item title is required");
  const db = getDb();

  const [created] = await db
    .insert(actionItems)
    .values({
      organizationId: session.orgId,
      ownerId: input.ownerId || session.userId,
      title: cleanTitle,
      dueDate: input.dueDate?.trim() || "Next Week",
      isDone: false,
    })
    .returning({ id: actionItems.id });

  revalidatePath("/");
  return { ok: true, id: created.id };
}

export async function addTeamMemberAction(input: {
  fullName: string;
  email: string;
  jobTitle?: string;
  role?: "owner" | "leader" | "advisor";
}) {
  const session = await requireOrgSession();
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  if (!email || !email.includes("@")) throw new Error("Valid email is required");
  if (!fullName) throw new Error("Full name is required");

  const db = getDb();
  const palette = [
    "bg-indigo-600 text-white",
    "bg-sky-600 text-white",
    "bg-emerald-600 text-white",
    "bg-amber-600 text-white",
    "bg-rose-600 text-white",
    "bg-violet-600 text-white",
  ];
  const color = palette[Math.floor(Math.random() * palette.length)];

  let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    [user] = await db
      .insert(users)
      .values({ email, fullName, avatarColor: color })
      .returning();
  }

  await db
    .insert(memberships)
    .values({
      userId: user.id,
      organizationId: session.orgId,
      role: input.role || "leader",
      jobTitle: input.jobTitle?.trim() || "Leadership Team",
    })
    .onConflictDoNothing();

  await sendEmail({
    to: email,
    subject: `You're invited to ${session.orgName} on WeeklyRhythm`,
    text: `Hi ${fullName},\n\n${session.fullName} added you to ${session.orgName}'s Leadership Dashboard.\nSign in anytime with your email (no password needed): ${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login`,
  });

  revalidatePath("/");
  return {
    ok: true,
    leader: {
      id: user.id,
      name: user.fullName,
      email: user.email,
      role: input.jobTitle?.trim() || "Leadership Team",
      memberRole: input.role || "leader",
      initials: (fullName.split(/\s+/).map((p) => p[0] || "").join("").slice(0, 2) || "LT").toUpperCase(),
      color: user.avatarColor,
    },
  };
}

export async function removeTeamMemberAction(targetUserId: string) {
  const session = await requireOrgSession();
  if (targetUserId === session.userId) {
    throw new Error("You cannot remove yourself from the workspace.");
  }
  const db = getDb();
  await db
    .delete(memberships)
    .where(
      and(
        eq(memberships.organizationId, session.orgId),
        eq(memberships.userId, targetUserId)
      )
    );
  revalidatePath("/");
  return { ok: true };
}
