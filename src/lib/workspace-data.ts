import { eq, inArray, asc, desc } from "drizzle-orm";
import { getDb } from "@/db";
import {
  organizations,
  memberships,
  users,
  kpis,
  kpiEntries,
  priorities,
  priorityMilestones,
  checkIns,
  blockers,
  actionItems,
} from "@/db/schema";
import type { OrgSession } from "./auth";

export interface WorkspaceLeader {
  id: string;
  name: string;
  email: string;
  role: string;
  memberRole: string;
  initials: string;
  color: string;
}

export interface WorkspaceKpi {
  id: string;
  ownerId: string;
  name: string;
  unit: "currency" | "percent" | "number";
  target: number;
  rule: "gte" | "lte";
  values: (number | "")[];
}

export interface WorkspaceMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface WorkspacePriority {
  id: string;
  ownerId: string;
  theme: string;
  title: string;
  health: "green" | "yellow" | "red" | "done";
  dueDate: string;
  note: string;
  progressMode: "milestones" | "metric";
  currentValue: number;
  targetValue: number | null;
  unitLabel: string;
  milestones: WorkspaceMilestone[];
}

export interface WorkspaceBlocker {
  id: string;
  ownerId: string;
  title: string;
  priority: "high" | "normal";
  category: string;
  notes: string;
  status: "open" | "solved";
  decision?: string;
}

export interface WorkspaceAction {
  id: string;
  ownerId: string;
  title: string;
  dueDate: string;
  done: boolean;
  fromBlocker: string | null;
}

export interface WorkspaceOrg {
  id: string;
  name: string;
  industry: string;
  syncSchedule: string;
  checkedInUserIds: string[];
  leaders: WorkspaceLeader[];
  kpis: WorkspaceKpi[];
  priorities: WorkspacePriority[];
  blockers: WorkspaceBlocker[];
  actions: WorkspaceAction[];
}

export interface WeekSlot {
  iso: string;
  label: string;
}

export function getRecentWeekSlots(count = 4): WeekSlot[] {
  const now = new Date();
  const day = now.getDay(); // 0=Sun, 1=Mon
  const diffToMon = day === 0 ? -6 : 1 - day;
  const currentMonday = new Date(now);
  currentMonday.setHours(0, 0, 0, 0);
  currentMonday.setDate(now.getDate() + diffToMon);

  const slots: WeekSlot[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(currentMonday);
    d.setDate(currentMonday.getDate() - i * 7);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    slots.push({ iso, label });
  }
  return slots;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (parts.map((p) => p[0] || "").join("").slice(0, 2) || "LT").toUpperCase();
}

export async function loadWorkspaceDataForSession(session: OrgSession): Promise<{
  orgs: WorkspaceOrg[];
  activeOrgId: string;
  currentUserId: string;
  weekSlots: WeekSlot[];
}> {
  const db = getDb();
  const weekSlots = getRecentWeekSlots(4);
  const weekIsos = weekSlots.map((w) => w.iso);
  const currentWeekIso = weekIsos[weekIsos.length - 1];

  const userMemberships = await db
    .select({
      orgId: organizations.id,
      name: organizations.name,
      industry: organizations.industryTemplate,
      syncDay: organizations.syncDay,
      syncTime: organizations.syncTime,
    })
    .from(memberships)
    .innerJoin(organizations, eq(memberships.organizationId, organizations.id))
    .where(eq(memberships.userId, session.userId));

  const orgIds = userMemberships.map((m) => m.orgId);
  if (orgIds.length === 0) {
    return { orgs: [], activeOrgId: session.orgId, currentUserId: session.userId, weekSlots };
  }

  const [
    allMembers,
    allKpis,
    allEntries,
    allPriorities,
    allMilestones,
    allCheckIns,
    allBlockers,
    allActions,
  ] = await Promise.all([
    db
      .select({
        orgId: memberships.organizationId,
        userId: users.id,
        email: users.email,
        fullName: users.fullName,
        avatarColor: users.avatarColor,
        jobTitle: memberships.jobTitle,
        memberRole: memberships.role,
      })
      .from(memberships)
      .innerJoin(users, eq(memberships.userId, users.id))
      .where(inArray(memberships.organizationId, orgIds)),
    db
      .select()
      .from(kpis)
      .where(inArray(kpis.organizationId, orgIds))
      .orderBy(asc(kpis.sortOrder)),
    db
      .select()
      .from(kpiEntries)
      .where(inArray(kpiEntries.organizationId, orgIds)),
    db
      .select()
      .from(priorities)
      .where(inArray(priorities.organizationId, orgIds))
      .orderBy(desc(priorities.createdAt)),
    db
      .select()
      .from(priorityMilestones)
      .where(inArray(priorityMilestones.organizationId, orgIds))
      .orderBy(asc(priorityMilestones.sortOrder)),
    db
      .select()
      .from(checkIns)
      .where(inArray(checkIns.organizationId, orgIds)),
    db
      .select()
      .from(blockers)
      .where(inArray(blockers.organizationId, orgIds))
      .orderBy(desc(blockers.createdAt)),
    db
      .select()
      .from(actionItems)
      .where(inArray(actionItems.organizationId, orgIds))
      .orderBy(desc(actionItems.createdAt)),
  ]);

  const orgs: WorkspaceOrg[] = userMemberships.map((m) => {
    const orgLeaders: WorkspaceLeader[] = allMembers
      .filter((mem) => mem.orgId === m.orgId)
      .map((mem) => ({
        id: mem.userId,
        name: mem.fullName,
        email: mem.email,
        role: mem.jobTitle,
        memberRole: mem.memberRole,
        initials: getInitials(mem.fullName),
        color: mem.avatarColor,
      }));

    const orgKpis: WorkspaceKpi[] = allKpis
      .filter((k) => k.organizationId === m.orgId && k.active)
      .map((k) => {
        const entryMap = new Map<string, number>();
        allEntries
          .filter((e) => e.kpiId === k.id)
          .forEach((e) => entryMap.set(e.weekStartDate, Number(e.value)));

        return {
          id: k.id,
          ownerId: k.ownerId,
          name: k.name,
          unit: (k.unitType as "currency" | "percent" | "number") || "number",
          target: Number(k.targetValue),
          rule: (k.rule as "gte" | "lte") || "gte",
          values: weekIsos.map((iso) => (entryMap.has(iso) ? entryMap.get(iso)! : "")),
        };
      });

    const orgPriorities: WorkspacePriority[] = allPriorities
      .filter((p) => p.organizationId === m.orgId)
      .map((p) => ({
        id: p.id,
        ownerId: p.ownerId,
        theme: p.themeName,
        title: p.title,
        health: (p.health as "green" | "yellow" | "red" | "done") || "green",
        dueDate: p.dueDate,
        note: p.statusNote,
        progressMode: (p.progressMode as "milestones" | "metric") || "milestones",
        currentValue: Number(p.currentValue ?? 0),
        targetValue: p.targetValue !== null && p.targetValue !== undefined ? Number(p.targetValue) : null,
        unitLabel: p.unitLabel || "",
        milestones: allMilestones
          .filter((ms) => ms.priorityId === p.id)
          .map((ms) => ({ id: ms.id, title: ms.title, done: ms.isDone })),
      }));

    const orgBlockers: WorkspaceBlocker[] = allBlockers
      .filter((b) => b.organizationId === m.orgId)
      .map((b) => ({
        id: b.id,
        ownerId: b.raisedById,
        title: b.title,
        priority: (b.priority as "high" | "normal") || "normal",
        category: b.category,
        notes: b.notes,
        status: (b.status as "open" | "solved") || "open",
        decision: b.decisionSummary ?? undefined,
      }));

    const blockerTitleById = new Map(orgBlockers.map((b) => [b.id, b.title]));

    const orgActions: WorkspaceAction[] = allActions
      .filter((a) => a.organizationId === m.orgId)
      .map((a) => ({
        id: a.id,
        ownerId: a.ownerId,
        title: a.title,
        dueDate: a.dueDate,
        done: a.isDone,
        fromBlocker: a.sourceBlockerId ? blockerTitleById.get(a.sourceBlockerId) ?? "Blocker" : null,
      }));

    const checkedInUserIds = allCheckIns
      .filter((c) => c.organizationId === m.orgId && c.weekStartDate === currentWeekIso)
      .map((c) => c.userId);

    return {
      id: m.orgId,
      name: m.name,
      industry: m.industry,
      syncSchedule: `${m.syncDay} · ${m.syncTime}`,
      checkedInUserIds,
      leaders: orgLeaders,
      kpis: orgKpis,
      priorities: orgPriorities,
      blockers: orgBlockers,
      actions: orgActions,
    };
  });

  return {
    orgs,
    activeOrgId: session.orgId,
    currentUserId: session.userId,
    weekSlots,
  };
}
