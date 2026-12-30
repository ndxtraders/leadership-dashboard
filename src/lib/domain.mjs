// Pure, zero-dependency domain logic shared by Next.js Server Actions, UI, and automated Node tests.

export const INDUSTRY_TEMPLATES = {
  agency: {
    id: "agency",
    label: "Agency & Professional Services",
    description: "Accounting, law, marketing, consulting, and creative studios",
    kpis: [
      { name: "Weekly Billable Revenue", unitType: "currency", targetValue: 45000, rule: "gte", suggestedRole: "Owner" },
      { name: "Team Billable Utilization %", unitType: "percent", targetValue: 78, rule: "gte", suggestedRole: "Operations" },
      { name: "New Qualified Proposals Sent", unitType: "number", targetValue: 6, rule: "gte", suggestedRole: "Sales" },
      { name: "Active Client Retainer Retention %", unitType: "percent", targetValue: 95, rule: "gte", suggestedRole: "Client Success" },
      { name: "Overdue Invoices (>30 Days)", unitType: "currency", targetValue: 8000, rule: "lte", suggestedRole: "Finance" },
      { name: "Deliverables Shipped On Time %", unitType: "percent", targetValue: 92, rule: "gte", suggestedRole: "Delivery" },
    ],
  },
  trades: {
    id: "trades",
    label: "Trades & Field Service",
    description: "HVAC, plumbing, electrical, landscaping, and property maintenance",
    kpis: [
      { name: "Weekly Collected Revenue", unitType: "currency", targetValue: 75000, rule: "gte", suggestedRole: "Owner" },
      { name: "On-Time Arrival Rate", unitType: "percent", targetValue: 92, rule: "gte", suggestedRole: "Operations" },
      { name: "Jobs Completed / Week", unitType: "number", targetValue: 110, rule: "gte", suggestedRole: "Dispatch" },
      { name: "Overdue Invoices (>30 Days)", unitType: "currency", targetValue: 12000, rule: "lte", suggestedRole: "Finance" },
      { name: "Estimate Close Rate", unitType: "percent", targetValue: 45, rule: "gte", suggestedRole: "Sales" },
      { name: "Callback / Rework Rate", unitType: "percent", targetValue: 3, rule: "lte", suggestedRole: "Quality" },
    ],
  },
  medical: {
    id: "medical",
    label: "Medical & Dental Practice",
    description: "Dental clinics, optometry, physical therapy, and outpatient care",
    kpis: [
      { name: "Weekly Production / Collections", unitType: "currency", targetValue: 55000, rule: "gte", suggestedRole: "Practice Owner" },
      { name: "Schedule Fill Rate %", unitType: "percent", targetValue: 90, rule: "gte", suggestedRole: "Front Desk" },
      { name: "New Patient Consults", unitType: "number", targetValue: 18, rule: "gte", suggestedRole: "Growth" },
      { name: "No-Show / Late Cancel Rate", unitType: "percent", targetValue: 5, rule: "lte", suggestedRole: "Operations" },
      { name: "Insurance Claims >30 Days", unitType: "currency", targetValue: 10000, rule: "lte", suggestedRole: "Billing" },
      { name: "New 5-Star Patient Reviews", unitType: "number", targetValue: 8, rule: "gte", suggestedRole: "Patient Experience" },
    ],
  },
  retail: {
    id: "retail",
    label: "Retail & E-Commerce",
    description: "Multi-location retail, specialty stores, and direct-to-consumer brands",
    kpis: [
      { name: "Weekly Gross Sales", unitType: "currency", targetValue: 60000, rule: "gte", suggestedRole: "Owner" },
      { name: "Gross Margin %", unitType: "percent", targetValue: 52, rule: "gte", suggestedRole: "Finance" },
      { name: "Orders Shipped Same-Day %", unitType: "percent", targetValue: 95, rule: "gte", suggestedRole: "Fulfillment" },
      { name: "Return / Defect Rate", unitType: "percent", targetValue: 3.5, rule: "lte", suggestedRole: "Quality" },
      { name: "Repeat Customer Order %", unitType: "percent", targetValue: 35, rule: "gte", suggestedRole: "Marketing" },
      { name: "Support Tickets Solved <24h %", unitType: "percent", targetValue: 94, rule: "gte", suggestedRole: "Support" },
    ],
  },
  manufacturing: {
    id: "manufacturing",
    label: "Manufacturing & Distribution",
    description: "Custom fabrication, food/beverage production, and regional wholesale",
    kpis: [
      { name: "Weekly Shipped Order Value", unitType: "currency", targetValue: 85000, rule: "gte", suggestedRole: "Owner" },
      { name: "On-Time Full Delivery (OTIF) %", unitType: "percent", targetValue: 96, rule: "gte", suggestedRole: "Plant Ops" },
      { name: "Scrap / Rework Rate %", unitType: "percent", targetValue: 2, rule: "lte", suggestedRole: "Quality" },
      { name: "Safety Incidents", unitType: "number", targetValue: 0, rule: "lte", suggestedRole: "Floor Lead" },
      { name: "New Wholesale Accounts", unitType: "number", targetValue: 3, rule: "gte", suggestedRole: "Sales" },
      { name: "Accounts Receivable >45 Days", unitType: "currency", targetValue: 15000, rule: "lte", suggestedRole: "Finance" },
    ],
  },
  blank: {
    id: "blank",
    label: "Start Blank",
    description: "Build your own custom scorecard from scratch",
    kpis: [],
  },
};

export function isKpiOnTarget(value, targetValue, rule = "gte") {
  if (value === null || value === undefined || value === "") return null;
  const v = Number(value);
  const t = Number(targetValue);
  if (Number.isNaN(v) || Number.isNaN(t)) return null;
  return rule === "lte" ? v <= t : v >= t;
}

export function formatKpiValue(value, unitType = "number") {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return "—";
  if (unitType === "currency") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(num);
  }
  if (unitType === "percent") {
    return `${num}%`;
  }
  return num.toLocaleString("en-US");
}

export function computeMilestoneProgress(milestones = []) {
  if (!Array.isArray(milestones) || milestones.length === 0) return 0;
  const doneCount = milestones.filter((m) => Boolean(m.isDone)).length;
  return Math.round((doneCount / milestones.length) * 100);
}

export function computePriorityProgress(priority) {
  if (!priority) return 0;
  if (priority.progressMode === "metric") {
    const target = Number(priority.targetValue);
    const current = Number(priority.currentValue ?? 0);
    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(current)) return 0;
    return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
  }
  const list = priority.milestones || [];
  if (list.length === 0) return priority.health === "done" ? 100 : 0;
  const doneCount = list.filter((m) => Boolean(m.isDone ?? m.done)).length;
  return Math.round((doneCount / list.length) * 100);
}

export function assertSameTenant(recordOrgId, sessionOrgId, entityName = "Record") {
  if (!sessionOrgId || !recordOrgId || recordOrgId !== sessionOrgId) {
    throw new Error(`Forbidden: ${entityName} does not belong to active organization`);
  }
  return true;
}

export function convertBlockerToActionPayload({
  organizationId,
  blocker,
  decisionSummary,
  actionTitle,
  actionOwnerId,
  dueDate,
}) {
  assertSameTenant(blocker.organizationId, organizationId, "Blocker");
  if (!actionTitle || !actionTitle.trim()) {
    throw new Error("Action item title is required when converting a blocker");
  }
  return {
    blockerUpdate: {
      id: blocker.id,
      status: "solved",
      decisionSummary: (decisionSummary || "Agreed on next step in weekly sync.").trim(),
    },
    actionInsert: {
      organizationId,
      ownerId: actionOwnerId || blocker.raisedById,
      sourceBlockerId: blocker.id,
      title: actionTitle.trim(),
      dueDate: dueDate || "Next Week",
      isDone: false,
    },
  };
}

export function buildWeeklySyncRecap({
  orgName,
  meetingDate,
  attendeeCount,
  totalLeaders,
  kpis = [],
  priorities = [],
  solvedBlockers = [],
  openActions = [],
}) {
  const offKpis = kpis.filter((k) => isKpiOnTarget(k.latestValue, k.targetValue, k.rule) === false);
  const hitCount = kpis.filter((k) => isKpiOnTarget(k.latestValue, k.targetValue, k.rule) === true).length;
  const offPriorities = priorities.filter((p) => p.health === "red" || p.health === "yellow");

  const lines = [
    `${orgName.toUpperCase()} — WEEKLY LEADERSHIP SYNC (${meetingDate})`,
    `Attendance: ${attendeeCount}/${totalLeaders} leaders`,
    "",
    `1. WEEKLY KPI SCORECARD: ${hitCount}/${kpis.length} On Target`,
    ...(offKpis.length
      ? offKpis.map(
          (k) =>
            `   - OFF TARGET: ${k.name} (${k.ownerName}): ${formatKpiValue(k.latestValue, k.unitType)} vs ${
              k.rule === "lte" ? "<=" : ">="
            } ${formatKpiValue(k.targetValue, k.unitType)}`
        )
      : ["   - Every tracked KPI hit target this week."]),
    "",
    `2. 90-DAY PRIORITIES NEEDING ATTENTION (${offPriorities.length})`,
    ...(offPriorities.length
      ? offPriorities.map(
          (p) => `   - [${p.health.toUpperCase()}] ${p.title} (${p.ownerName}) — ${p.statusNote || "No note"}`
        )
      : ["   - All 90-day priorities are Green / On Track."]),
    "",
    `3. DECISIONS MADE (${solvedBlockers.length})`,
    ...(solvedBlockers.length
      ? solvedBlockers.map((b) => `   - ${b.title} -> ${b.decisionSummary}`)
      : ["   - None logged this session."]),
    "",
    `4. OPEN 7-DAY ACTION ITEMS (${openActions.length})`,
    ...(openActions.length
      ? openActions.map((a) => `   - [ ] ${a.title} (${a.ownerName}, due ${a.dueDate})`)
      : ["   - All 7-day actions complete."]),
  ];

  return lines.join("\n");
}
