import test from "node:test";
import assert from "node:assert/strict";
import {
  INDUSTRY_TEMPLATES,
  isKpiOnTarget,
  formatKpiValue,
  computeMilestoneProgress,
  computePriorityProgress,
  assertSameTenant,
  convertBlockerToActionPayload,
  buildWeeklySyncRecap,
} from "../src/lib/domain.mjs";

test("KPI evaluation handles >= (gte) and <= (lte) targets, zero, and blank values", () => {
  assert.equal(isKpiOnTarget(75000, 75000, "gte"), true);
  assert.equal(isKpiOnTarget(74999, 75000, "gte"), false);
  assert.equal(isKpiOnTarget(2.1, 3, "lte"), true);
  assert.equal(isKpiOnTarget(3.1, 3, "lte"), false);
  assert.equal(isKpiOnTarget(0, 0, "lte"), true);
  assert.equal(isKpiOnTarget("", 100, "gte"), null);
  assert.equal(isKpiOnTarget(null, 100, "gte"), null);
});

test("KPI formatting renders currency, percent, numbers, and blank dashes cleanly", () => {
  assert.equal(formatKpiValue(79400, "currency"), "$79,400");
  assert.equal(formatKpiValue(92.5, "percent"), "92.5%");
  assert.equal(formatKpiValue(1200, "number"), "1,200");
  assert.equal(formatKpiValue("", "currency"), "—");
});

test("Milestone progress computes accurate integer percentages", () => {
  assert.equal(computeMilestoneProgress([]), 0);
  assert.equal(
    computeMilestoneProgress([{ isDone: true }, { isDone: false }, { isDone: true }]),
    67
  );
  assert.equal(computeMilestoneProgress([{ isDone: true }, { isDone: true }]), 100);
});

test("Priority progress handles both numeric targets and milestone checklists", () => {
  assert.equal(
    computePriorityProgress({ progressMode: "metric", currentValue: 34, targetValue: 90 }),
    38
  );
  assert.equal(
    computePriorityProgress({ progressMode: "metric", currentValue: 120, targetValue: 90 }),
    100
  );
  assert.equal(
    computePriorityProgress({ progressMode: "metric", currentValue: 0, targetValue: 90 }),
    0
  );
  assert.equal(
    computePriorityProgress({
      progressMode: "milestones",
      milestones: [{ done: true }, { done: false }, { done: true }],
    }),
    67
  );
});

test("Multi-tenant isolation rejects cross-organization record access", () => {
  assert.equal(assertSameTenant("org-1", "org-1", "KPI"), true);
  assert.throws(
    () => assertSameTenant("org-2", "org-1", "KPI"),
    /Forbidden: KPI does not belong to active organization/
  );
  assert.throws(() => assertSameTenant("org-1", "", "Blocker"), /Forbidden/);
});

test("Blocker-to-7-Day-Action conversion enforces tenant match and returns atomic payloads", () => {
  const blocker = {
    id: "blk-1",
    organizationId: "org-alpha",
    raisedById: "user-sarah",
    title: "Warehouse pickup delay",
  };
  const result = convertBlockerToActionPayload({
    organizationId: "org-alpha",
    blocker,
    decisionSummary: "Pre-stage bins at 4:30 PM daily",
    actionTitle: "Set up evening staging rack",
    actionOwnerId: "user-david",
    dueDate: "Jan 5",
  });

  assert.equal(result.blockerUpdate.status, "solved");
  assert.equal(result.actionInsert.organizationId, "org-alpha");
  assert.equal(result.actionInsert.sourceBlockerId, "blk-1");
  assert.equal(result.actionInsert.ownerId, "user-david");
  assert.equal(result.actionInsert.isDone, false);

  assert.throws(
    () =>
      convertBlockerToActionPayload({
        organizationId: "org-beta",
        blocker,
        decisionSummary: "Hack",
        actionTitle: "Unauthorized",
      }),
    /Forbidden/
  );
});

test("Industry starter templates cover 5 industries plus Blank with valid KPI schemas", () => {
  const keys = Object.keys(INDUSTRY_TEMPLATES);
  assert.ok(keys.includes("agency"));
  assert.ok(keys.includes("trades"));
  assert.ok(keys.includes("medical"));
  assert.ok(keys.includes("retail"));
  assert.ok(keys.includes("manufacturing"));
  assert.ok(keys.includes("blank"));

  for (const key of ["agency", "trades", "medical", "retail", "manufacturing"]) {
    const tpl = INDUSTRY_TEMPLATES[key];
    assert.ok(tpl.kpis.length >= 6, `${key} should have at least 6 starter KPIs`);
    for (const kpi of tpl.kpis) {
      assert.ok(["currency", "percent", "number"].includes(kpi.unitType));
      assert.ok(["gte", "lte"].includes(kpi.rule));
    }
  }
});

test("Weekly Sync Recap summarizes off-target KPIs, off-track priorities, decisions, and actions", () => {
  const recap = buildWeeklySyncRecap({
    orgName: "Northstar Digital Agency",
    meetingDate: "Dec 29, 2026",
    attendeeCount: 7,
    totalLeaders: 7,
    kpis: [
      { name: "Billable Revenue", ownerName: "Alex", latestValue: 48000, targetValue: 45000, unitType: "currency", rule: "gte" },
      { name: "Overdue Invoices", ownerName: "Elena", latestValue: 12000, targetValue: 8000, unitType: "currency", rule: "lte" },
    ],
    priorities: [
      { title: "Hire Senior Paid Media Lead", ownerName: "Alex", health: "red", statusNote: "Only 2 applicants" },
    ],
    solvedBlockers: [
      { title: "Contractor capacity", decisionSummary: "Approved 20h/wk fractional analyst" },
    ],
    openActions: [
      { title: "Send offer letter to fractional analyst", ownerName: "Alex", dueDate: "Jan 5" },
    ],
  });

  assert.match(recap, /NORTHSTAR DIGITAL AGENCY/);
  assert.match(recap, /1\/2 On Target/);
  assert.match(recap, /OFF TARGET: Overdue Invoices/);
  assert.match(recap, /\[RED\] Hire Senior Paid Media Lead/);
  assert.match(recap, /Approved 20h\/wk fractional analyst/);
  assert.match(recap, /Send offer letter to fractional analyst/);
});
