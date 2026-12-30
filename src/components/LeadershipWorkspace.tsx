"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Building2,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  BarChart3,
  Target,
  Clock,
  SlidersHorizontal,
  X,
  Check,
  Play,
  Pause,
  RotateCcw,
  Flag,
  ArrowRight,
  Copy,
  Filter,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ListChecks,
  MessageSquareWarning,
  Users,
  Layers,
  Wand2,
  LogOut,
  Database,
} from "lucide-react";
import type { WorkspaceOrg, WeekSlot } from "@/lib/workspace-data";
import {
  upsertKpiEntryAction,
  toggleMilestoneAction,
  addMilestoneAction,
  updatePriorityHealthAction,
  createBlockerAction,
  solveBlockerAction,
  toggleActionItemAction,
  submitMondayCheckInAction,
  completeOnboardingAction,
  switchOrganizationAction,
  saveSyncSessionAction,
} from "@/app/actions";

// --- Industry Starter Templates ---

const INDUSTRY_TEMPLATES = [
  {
    id: "agency",
    label: "Agency & Professional Services",
    desc: "Accounting, law, marketing, consulting & studios",
    kpis: [
      { name: "Weekly Billable Revenue", unit: "currency" as const, target: 45000, rule: "gte" as const },
      { name: "Team Billable Utilization", unit: "percent" as const, target: 78, rule: "gte" as const },
      { name: "Qualified Proposals Sent", unit: "number" as const, target: 6, rule: "gte" as const },
      { name: "Deliverables Shipped On Time", unit: "percent" as const, target: 92, rule: "gte" as const },
      { name: "Overdue Invoices (>30 Days)", unit: "currency" as const, target: 8000, rule: "lte" as const },
      { name: "Client Retention Rate", unit: "percent" as const, target: 95, rule: "gte" as const },
    ],
  },
  {
    id: "trades",
    label: "Trades & Field Service",
    desc: "HVAC, plumbing, electrical, landscaping & maintenance",
    kpis: [
      { name: "Weekly Collected Revenue", unit: "currency" as const, target: 75000, rule: "gte" as const },
      { name: "On-Time Arrival Rate", unit: "percent" as const, target: 92, rule: "gte" as const },
      { name: "Jobs Completed / Week", unit: "number" as const, target: 110, rule: "gte" as const },
      { name: "Overdue Invoices (>30 Days)", unit: "currency" as const, target: 12000, rule: "lte" as const },
      { name: "Estimate Close Rate", unit: "percent" as const, target: 45, rule: "gte" as const },
      { name: "Callback / Rework Rate", unit: "percent" as const, target: 3, rule: "lte" as const },
    ],
  },
  {
    id: "medical",
    label: "Medical & Dental Practice",
    desc: "Dental clinics, optometry, PT & outpatient care",
    kpis: [
      { name: "Weekly Collections", unit: "currency" as const, target: 55000, rule: "gte" as const },
      { name: "Schedule Fill Rate", unit: "percent" as const, target: 90, rule: "gte" as const },
      { name: "New Patient Consults", unit: "number" as const, target: 18, rule: "gte" as const },
      { name: "No-Show / Late Cancel Rate", unit: "percent" as const, target: 5, rule: "lte" as const },
      { name: "Insurance Claims >30 Days", unit: "currency" as const, target: 10000, rule: "lte" as const },
      { name: "New 5-Star Patient Reviews", unit: "number" as const, target: 8, rule: "gte" as const },
    ],
  },
  {
    id: "retail",
    label: "Retail & E-Commerce",
    desc: "Specialty stores, multi-location retail & DTC brands",
    kpis: [
      { name: "Weekly Gross Sales", unit: "currency" as const, target: 60000, rule: "gte" as const },
      { name: "Gross Margin %", unit: "percent" as const, target: 52, rule: "gte" as const },
      { name: "Same-Day Fulfillment Rate", unit: "percent" as const, target: 95, rule: "gte" as const },
      { name: "Return / Defect Rate", unit: "percent" as const, target: 3.5, rule: "lte" as const },
      { name: "Repeat Customer Order %", unit: "percent" as const, target: 35, rule: "gte" as const },
      { name: "Support Tickets Solved <24h", unit: "percent" as const, target: 94, rule: "gte" as const },
    ],
  },
  {
    id: "manufacturing",
    label: "Manufacturing & Distribution",
    desc: "Custom fabrication, food/bev & regional wholesale",
    kpis: [
      { name: "Weekly Shipped Order Value", unit: "currency" as const, target: 85000, rule: "gte" as const },
      { name: "On-Time Full Delivery (OTIF)", unit: "percent" as const, target: 96, rule: "gte" as const },
      { name: "Scrap / Rework Rate", unit: "percent" as const, target: 2, rule: "lte" as const },
      { name: "Safety Incidents", unit: "number" as const, target: 0, rule: "lte" as const },
      { name: "New Wholesale Accounts", unit: "number" as const, target: 3, rule: "gte" as const },
      { name: "AR >45 Days", unit: "currency" as const, target: 15000, rule: "lte" as const },
    ],
  },
  {
    id: "blank",
    label: "Start Blank",
    desc: "Build your own custom KPIs & priorities from scratch",
    kpis: [],
  },
];

const AVATAR_COLORS = [
  "bg-slate-900 text-white",
  "bg-indigo-600 text-white",
  "bg-sky-600 text-white",
  "bg-emerald-600 text-white",
  "bg-amber-600 text-white",
  "bg-rose-600 text-white",
  "bg-violet-600 text-white",
];

const MEETING_SEGMENTS = [
  { id: "checkin", label: "Check-In", mins: 5 },
  { id: "kpis", label: "Weekly KPIs", mins: 10 },
  { id: "priorities", label: "90-Day Priorities", mins: 10 },
  { id: "actions", label: "7-Day Actions", mins: 5 },
  { id: "blockers", label: "Solve Blockers", mins: 30 },
];

const DEMO_ORGS: WorkspaceOrg[] = [
  {
    id: "org-agency",
    name: "Northstar Digital Agency",
    industry: "Agency & Professional Services",
    syncSchedule: "Tuesdays · 9:00 AM",
    checkedInUserIds: ["alex", "jordan", "priya", "marcus", "claire"],
    leaders: [
      { id: "alex", name: "Alex Rivera", role: "Founder & Managing Partner", initials: "AR", color: AVATAR_COLORS[0] },
      { id: "jordan", name: "Jordan Patel", role: "Operations Director", initials: "JP", color: AVATAR_COLORS[1] },
      { id: "priya", name: "Priya Nair", role: "Client Success Lead", initials: "PN", color: AVATAR_COLORS[2] },
      { id: "marcus", name: "Marcus Cole", role: "Finance & Billing", initials: "MC", color: AVATAR_COLORS[3] },
      { id: "claire", name: "Claire Bennett", role: "Sales & New Business", initials: "CB", color: AVATAR_COLORS[4] },
      { id: "devon", name: "Devon Brooks", role: "Creative & Delivery Lead", initials: "DB", color: AVATAR_COLORS[5] },
    ],
    kpis: [
      { id: "a-kpi-1", ownerId: "alex", name: "Weekly Billable Revenue", unit: "currency", target: 48000, rule: "gte", values: [49200, 47100, 51400, 50800] },
      { id: "a-kpi-2", ownerId: "jordan", name: "Team Billable Utilization", unit: "percent", target: 78, rule: "gte", values: [81, 79, 76, 73] },
      { id: "a-kpi-3", ownerId: "priya", name: "Active Retainer Retention", unit: "percent", target: 95, rule: "gte", values: [96, 96, 97, 97] },
      { id: "a-kpi-4", ownerId: "marcus", name: "Overdue Invoices (>30 Days)", unit: "currency", target: 8000, rule: "lte", values: [6400, 7200, 9100, 12400] },
      { id: "a-kpi-5", ownerId: "claire", name: "Qualified Proposals Sent", unit: "number", target: 6, rule: "gte", values: [7, 5, 8, 7] },
      { id: "a-kpi-6", ownerId: "devon", name: "Deliverables Shipped On Time", unit: "percent", target: 92, rule: "gte", values: [94, 93, 95, 93] },
    ],
    priorities: [
      {
        id: "a-pri-1",
        ownerId: "alex",
        theme: "Team & Capacity",
        title: "Hire Senior Paid Media Strategist before Q1 client launches",
        health: "red",
        dueDate: "Feb 28",
        note: "Only 2 strong applicants from job boards. Shifting to direct LinkedIn outreach and team referrals.",
        milestones: [
          { id: "am-1", title: "Finalize role scorecard & salary band", done: true },
          { id: "am-2", title: "Interview 5 qualified candidates", done: false },
          { id: "am-3", title: "Extend offer & start onboarding", done: false },
        ],
      },
      {
        id: "a-pri-2",
        ownerId: "jordan",
        theme: "Operational Rhythm",
        title: "Standardize client kickoff checklist across all 3 delivery pods",
        health: "yellow",
        dueDate: "Feb 15",
        note: "Draft SOP approved; Pod 2 had scope creep last week that dipped billable utilization to 73%.",
        milestones: [
          { id: "am-4", title: "Write 10-step onboarding SOP", done: true },
          { id: "am-5", title: "Train all 3 pod leads on weekly scope guardrails", done: true },
          { id: "am-6", title: "Audit first 5 new client kickoffs", done: false },
        ],
      },
      {
        id: "a-pri-3",
        ownerId: "claire",
        theme: "Predictable Growth",
        title: "Launch quarterly QBR upsell playbook for top 15 retainer clients",
        health: "green",
        dueDate: "Mar 31",
        note: "4 QBR decks completed; 2 clients already added CRO retainers.",
        milestones: [
          { id: "am-7", title: "Build 1-page QBR ROI scorecard template", done: true },
          { id: "am-8", title: "Book Q1 review calls with top 15 accounts", done: true },
          { id: "am-9", title: "Close $12k/mo in expansion retainers", done: false },
        ],
      },
    ],
    blockers: [
      {
        id: "a-blk-1",
        ownerId: "jordan",
        title: "Billable utilization dipped to 73% due to unbilled revision rounds on 2 web builds",
        priority: "high",
        category: "KPI Miss",
        notes: "Need agreement on enforcing a 2-revision cap before issuing change orders.",
        status: "open",
      },
      {
        id: "a-blk-2",
        ownerId: "marcus",
        title: "Overdue invoices reached $12.4k — two legacy accounts at 40+ days",
        priority: "high",
        category: "Finance",
        notes: "Should we pause ad-hoc creative requests until Q4 invoices clear?",
        status: "open",
      },
    ],
    actions: [
      { id: "a-act-1", ownerId: "marcus", title: "Call CFO at Summit Logistics to confirm ACH payment date", dueDate: "Jan 2", done: false, fromBlocker: "Overdue invoices" },
      { id: "a-act-2", ownerId: "claire", title: "Send revised Q1 retainer proposal to Harbor Health", dueDate: "Jan 3", done: true, fromBlocker: null },
    ],
  },
];

function formatMetric(value: number | "", unit: "currency" | "percent" | "number"): string {
  if (value === "" || value === null || value === undefined || Number.isNaN(Number(value))) return "—";
  const num = Number(value);
  if (unit === "currency") {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(num);
  }
  if (unit === "percent") return `${num}%`;
  return num.toLocaleString("en-US");
}

function isKpiHit(value: number | "", target: number, rule: "gte" | "lte"): boolean | null {
  if (value === "" || value === null || value === undefined || Number.isNaN(Number(value))) return null;
  const num = Number(value);
  return rule === "lte" ? num <= target : num >= target;
}

function milestonePct(milestones: { done: boolean }[]): number {
  if (!milestones || milestones.length === 0) return 0;
  return Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100);
}

const HEALTH_META = {
  red: { label: "Stalled", dot: "bg-rose-500", header: "bg-rose-50 text-rose-900 border-rose-200" },
  yellow: { label: "Caution", dot: "bg-amber-500", header: "bg-amber-50 text-amber-900 border-amber-200" },
  green: { label: "On Track", dot: "bg-emerald-500", header: "bg-emerald-50 text-emerald-900 border-emerald-200" },
  done: { label: "Done", dot: "bg-slate-600", header: "bg-slate-100 text-slate-800 border-slate-200" },
} as const;

interface LeadershipWorkspaceProps {
  isLiveDb?: boolean;
  initialOrgs?: WorkspaceOrg[];
  initialActiveOrgId?: string;
  initialUserId?: string;
  weekSlots?: WeekSlot[];
}

export default function LeadershipWorkspace({
  isLiveDb = false,
  initialOrgs,
  initialActiveOrgId,
  initialUserId,
  weekSlots = [
    { iso: "2026-12-07", label: "Dec 7" },
    { iso: "2026-12-14", label: "Dec 14" },
    { iso: "2026-12-21", label: "Dec 21" },
    { iso: "2026-12-28", label: "Dec 28" },
  ],
}: LeadershipWorkspaceProps) {
  const startingOrgs = initialOrgs && initialOrgs.length > 0 ? initialOrgs : DEMO_ORGS;
  const [orgs, setOrgs] = useState<WorkspaceOrg[]>(startingOrgs);
  const [activeOrgId, setActiveOrgId] = useState<string>(initialActiveOrgId || startingOrgs[0].id);
  const [activeTab, setActiveTab] = useState<"health" | "scorecard" | "priorities" | "sync">("health");
  const [currentUserId, setCurrentUserId] = useState<string>(
    initialUserId || startingOrgs[0].leaders[0]?.id || ""
  );
  const [onlyMine, setOnlyMine] = useState(false);

  const [editingCell, setEditingCell] = useState<{ kpiId: string; weekIdx: number } | null>(null);
  const [editingVal, setEditingVal] = useState("");
  const [expandedPriorityIds, setExpandedPriorityIds] = useState<string[]>(
    startingOrgs[0]?.priorities.slice(0, 2).map((p) => p.id) || []
  );
  const [newMilestoneText, setNewMilestoneText] = useState<Record<string, string>>({});
  const [newBlockerInput, setNewBlockerInput] = useState("");

  // Guided Monday Check-In Drawer State
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInStep, setCheckInStep] = useState(1);
  const [checkInKpiDraft, setCheckInKpiDraft] = useState<Record<string, string>>({});
  const [checkInBlocker, setCheckInBlocker] = useState("");

  // 3-Step Self-Serve Onboarding Wizard Modal
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardStep, setOnboardStep] = useState(1);
  const [onboardCompany, setOnboardCompany] = useState("");
  const [onboardTemplateId, setOnboardTemplateId] = useState("agency");
  const [onboardLeaders, setOnboardLeaders] = useState([
    { name: "Taylor Morgan", role: "Owner", email: "taylor@company.com" },
    { name: "Sam Chen", role: "Operations", email: "sam@company.com" },
    { name: "Jamie Alvarez", role: "Sales", email: "jamie@company.com" },
    { name: "Riley Brooks", role: "Finance", email: "riley@company.com" },
  ]);
  const [onboardSyncDay, setOnboardSyncDay] = useState("Tuesdays");
  const [onboardSyncTime, setOnboardSyncTime] = useState("9:00 AM");

  // Solve Blocker Modal
  const [solvingBlocker, setSolvingBlocker] = useState<WorkspaceOrg["blockers"][number] | null>(null);
  const [solveForm, setSolveForm] = useState({
    decision: "",
    createAction: true,
    actionTitle: "",
    actionOwner: "",
    dueDate: "Jan 5",
  });

  // Weekly Sync State
  const [timerSeconds, setTimerSeconds] = useState(3600);
  const [timerRunning, setTimerRunning] = useState(false);
  const [activeSegment, setActiveSegment] = useState("kpis");
  const [presentIds, setPresentIds] = useState<string[]>(
    startingOrgs[0]?.leaders.map((l) => l.id) || []
  );
  const [showRecapModal, setShowRecapModal] = useState(false);

  // Toast
  const [toast, setToast] = useState<string | null>(null);
  const toastRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 3200);
  };

  const activeOrg = useMemo(
    () => orgs.find((o) => o.id === activeOrgId) || orgs[0],
    [orgs, activeOrgId]
  );
  const activeLeader = useMemo(
    () => activeOrg.leaders.find((l) => l.id === currentUserId) || activeOrg.leaders[0],
    [activeOrg, currentUserId]
  );

  useEffect(() => {
    if (!activeOrg.leaders.some((l) => l.id === currentUserId) && activeOrg.leaders[0]) {
      setCurrentUserId(activeOrg.leaders[0].id);
    }
    setPresentIds(activeOrg.leaders.map((l) => l.id));
  }, [activeOrgId, activeOrg.leaders, currentUserId]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSeconds((s) => (s <= 1 ? (setTimerRunning(false), 0) : s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const updateActiveOrg = (updater: (org: WorkspaceOrg) => WorkspaceOrg) => {
    setOrgs((prev) => prev.map((o) => (o.id === activeOrg.id ? updater(o) : o)));
  };

  const getLeader = (id: string) =>
    activeOrg.leaders.find((l) => l.id === id) ||
    activeOrg.leaders[0] || { id: "", name: "Team", role: "Leader", initials: "LT", color: AVATAR_COLORS[0] };

  const currentWeekIso = weekSlots[weekSlots.length - 1]?.iso || "2026-12-28";

  const kpiStats = useMemo(() => {
    let hit = 0;
    let miss = 0;
    activeOrg.kpis.forEach((k) => {
      const s = isKpiHit(k.values[3], k.target, k.rule);
      if (s === true) hit += 1;
      if (s === false) miss += 1;
    });
    return { hit, miss, total: activeOrg.kpis.length };
  }, [activeOrg.kpis]);

  const openBlockers = useMemo(
    () => activeOrg.blockers.filter((b) => b.status === "open"),
    [activeOrg.blockers]
  );
  const solvedBlockers = useMemo(
    () => activeOrg.blockers.filter((b) => b.status === "solved"),
    [activeOrg.blockers]
  );

  const healthItems = useMemo(() => {
    const items: {
      id: string;
      kind: "kpi" | "priority";
      title: string;
      ownerId: string;
      health: "red" | "yellow" | "green";
      detail: string;
    }[] = [];

    activeOrg.kpis.forEach((k) => {
      const hit = isKpiHit(k.values[3], k.target, k.rule);
      if (hit === false) {
        items.push({
          id: k.id,
          kind: "kpi",
          title: k.name,
          ownerId: k.ownerId,
          health: "red",
          detail: `${formatMetric(k.values[3], k.unit)} vs target ${k.rule === "lte" ? "≤" : "≥"} ${formatMetric(k.target, k.unit)}`,
        });
      }
    });
    activeOrg.priorities.forEach((p) => {
      if (p.health === "done") return;
      items.push({
        id: p.id,
        kind: "priority",
        title: p.title,
        ownerId: p.ownerId,
        health: p.health,
        detail: `${milestonePct(p.milestones)}% milestones · ${p.note}`,
      });
    });
    return onlyMine && activeLeader ? items.filter((i) => i.ownerId === activeLeader.id) : items;
  }, [activeOrg, onlyMine, activeLeader]);

  // --- Mutations (Optimistic UI + Live Neon Server Actions) ---

  const handleSwitchOrg = async (nextOrgId: string) => {
    setActiveOrgId(nextOrgId);
    if (isLiveDb) {
      try {
        await switchOrganizationAction(nextOrgId);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not switch organization");
      }
    }
  };

  const commitKpiCell = async () => {
    if (!editingCell) return;
    const { kpiId, weekIdx } = editingCell;
    const trimmed = editingVal.trim();
    const parsed: number | "" = trimmed === "" ? "" : Number(trimmed);
    if (trimmed !== "" && Number.isNaN(parsed)) {
      setEditingCell(null);
      return;
    }

    updateActiveOrg((org) => ({
      ...org,
      kpis: org.kpis.map((k) => {
        if (k.id !== kpiId) return k;
        const vals = [...k.values];
        vals[weekIdx] = parsed;
        return { ...k, values: vals };
      }),
    }));
    setEditingCell(null);

    if (isLiveDb && typeof parsed === "number") {
      try {
        await upsertKpiEntryAction({
          kpiId,
          weekStartDate: weekSlots[weekIdx]?.iso || currentWeekIso,
          value: parsed,
        });
        showToast("Saved to Neon Postgres");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save KPI");
      }
    } else {
      showToast("Weekly number saved");
    }
  };

  const flagToBlockers = async (
    title: string,
    ownerId: string,
    category: string,
    notes: string
  ) => {
    if (openBlockers.some((b) => b.title.toLowerCase() === title.toLowerCase())) {
      showToast("Already on the Weekly Sync blockers queue");
      return;
    }
    const tempId = `blk-${Date.now()}`;
    updateActiveOrg((org) => ({
      ...org,
      blockers: [
        { id: tempId, ownerId, title, priority: "high", category, notes, status: "open" },
        ...org.blockers,
      ],
    }));

    if (isLiveDb) {
      try {
        const res = await createBlockerAction({ title, category, priority: "high", notes });
        updateActiveOrg((org) => ({
          ...org,
          blockers: org.blockers.map((b) => (b.id === tempId ? { ...b, id: res.id } : b)),
        }));
        showToast("Blocker saved for Weekly Sync");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create blocker");
      }
    } else {
      showToast("Flagged for Weekly Sync");
    }
  };

  const setPriorityHealth = async (priId: string, health: "green" | "yellow" | "red" | "done") => {
    updateActiveOrg((org) => ({
      ...org,
      priorities: org.priorities.map((p) => (p.id === priId ? { ...p, health } : p)),
    }));
    if (isLiveDb) {
      try {
        await updatePriorityHealthAction(priId, health);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update priority");
      }
    }
  };

  const updatePriorityNote = (priId: string, note: string) => {
    updateActiveOrg((org) => ({
      ...org,
      priorities: org.priorities.map((p) => (p.id === priId ? { ...p, note } : p)),
    }));
  };

  const toggleMilestone = async (priId: string, msId: string) => {
    const targetPri = activeOrg.priorities.find((p) => p.id === priId);
    const targetMs = targetPri?.milestones.find((m) => m.id === msId);
    const nextDone = targetMs ? !targetMs.done : true;

    updateActiveOrg((org) => ({
      ...org,
      priorities: org.priorities.map((p) =>
        p.id === priId
          ? {
              ...p,
              milestones: p.milestones.map((m) => (m.id === msId ? { ...m, done: nextDone } : m)),
            }
          : p
      ),
    }));

    if (isLiveDb) {
      try {
        await toggleMilestoneAction(msId, nextDone);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to toggle milestone");
      }
    }
  };

  const addMilestone = async (priId: string) => {
    const title = (newMilestoneText[priId] || "").trim();
    if (!title) return;
    const tempId = `ms-${Date.now()}`;
    updateActiveOrg((org) => ({
      ...org,
      priorities: org.priorities.map((p) =>
        p.id === priId
          ? { ...p, milestones: [...p.milestones, { id: tempId, title, done: false }] }
          : p
      ),
    }));
    setNewMilestoneText((prev) => ({ ...prev, [priId]: "" }));

    if (isLiveDb) {
      try {
        const res = await addMilestoneAction(priId, title);
        updateActiveOrg((org) => ({
          ...org,
          priorities: org.priorities.map((p) =>
            p.id === priId
              ? {
                  ...p,
                  milestones: p.milestones.map((m) => (m.id === tempId ? { ...m, id: res.id } : m)),
                }
              : p
          ),
        }));
        showToast("Milestone saved");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to add milestone");
      }
    } else {
      showToast("Milestone added");
    }
  };

  const openCheckInDrawer = () => {
    const mine = activeOrg.kpis.filter((k) => k.ownerId === activeLeader.id);
    const draft: Record<string, string> = {};
    mine.forEach((k) => {
      draft[k.id] = k.values[3] === "" ? "" : String(k.values[3]);
    });
    setCheckInKpiDraft(draft);
    setCheckInBlocker("");
    setCheckInStep(1);
    setCheckInOpen(true);
  };

  const finishCheckIn = async () => {
    const kpiUpdates: { kpiId: string; value: number }[] = [];
    Object.entries(checkInKpiDraft).forEach(([kpiId, raw]) => {
      const num = Number(raw.trim());
      if (raw.trim() !== "" && !Number.isNaN(num)) {
        kpiUpdates.push({ kpiId, value: num });
      }
    });

    updateActiveOrg((org) => {
      const nextKpis = org.kpis.map((k) => {
        if (!(k.id in checkInKpiDraft)) return k;
        const raw = checkInKpiDraft[k.id].trim();
        const num: number | "" = raw === "" ? "" : Number(raw);
        if (raw !== "" && Number.isNaN(num)) return k;
        const vals = [...k.values];
        vals[3] = num;
        return { ...k, values: vals };
      });
      const nextBlockers = checkInBlocker.trim()
        ? [
            {
              id: `blk-${Date.now()}`,
              ownerId: activeLeader.id,
              title: checkInBlocker.trim(),
              priority: "high" as const,
              category: "Check-In",
              notes: `Submitted by ${activeLeader.name} during weekly check-in.`,
              status: "open" as const,
            },
            ...org.blockers,
          ]
        : org.blockers;
      const nextCheckedIn = org.checkedInUserIds.includes(activeLeader.id)
        ? org.checkedInUserIds
        : [...org.checkedInUserIds, activeLeader.id];

      return { ...org, kpis: nextKpis, blockers: nextBlockers, checkedInUserIds: nextCheckedIn };
    });
    setCheckInOpen(false);

    if (isLiveDb) {
      try {
        // Persist updated priority notes too
        const myPris = activeOrg.priorities.filter((p) => p.ownerId === activeLeader.id);
        for (const p of myPris) {
          await updatePriorityHealthAction(p.id, p.health, p.note);
        }
        await submitMondayCheckInAction({
          weekStartDate: currentWeekIso,
          kpiUpdates,
          blockerTitle: checkInBlocker.trim() || undefined,
          digestSummary: `${activeLeader.name} updated ${kpiUpdates.length} KPIs and ${myPris.length} priorities.`,
        });
        showToast("Check-in saved to Neon Postgres!");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to persist check-in");
      }
    } else {
      showToast(`Weekly check-in complete for ${activeLeader.name.split(" ")[0]}!`);
    }
  };

  const handleSolveConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solvingBlocker) return;
    const targetBlocker = solvingBlocker;

    updateActiveOrg((org) => ({
      ...org,
      blockers: org.blockers.map((b) =>
        b.id === targetBlocker.id
          ? { ...b, status: "solved", decision: solveForm.decision.trim() || "Resolved in Weekly Sync." }
          : b
      ),
      actions:
        solveForm.createAction && solveForm.actionTitle.trim()
          ? [
              {
                id: `act-${Date.now()}`,
                ownerId: solveForm.actionOwner || targetBlocker.ownerId,
                title: solveForm.actionTitle.trim(),
                dueDate: solveForm.dueDate || "Jan 5",
                done: false,
                fromBlocker: targetBlocker.title,
              },
              ...org.actions,
            ]
          : org.actions,
    }));
    setSolvingBlocker(null);

    if (isLiveDb) {
      try {
        await solveBlockerAction({
          blockerId: targetBlocker.id,
          decisionSummary: solveForm.decision,
          createAction: solveForm.createAction,
          actionTitle: solveForm.actionTitle,
          actionOwnerId: solveForm.actionOwner || targetBlocker.ownerId,
          dueDate: solveForm.dueDate || "Jan 5",
        });
        showToast("Blocker solved & 7-day Action saved");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save resolution");
      }
    } else {
      showToast("Blocker solved & 7-day Action Item created");
    }
  };

  const handleToggleActionItem = async (actionId: string) => {
    const existing = activeOrg.actions.find((a) => a.id === actionId);
    const nextDone = existing ? !existing.done : true;

    updateActiveOrg((org) => ({
      ...org,
      actions: org.actions.map((a) => (a.id === actionId ? { ...a, done: nextDone } : a)),
    }));

    if (isLiveDb) {
      try {
        await toggleActionItemAction(actionId, nextDone);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update action item");
      }
    }
  };

  const completeOnboarding = async () => {
    const cleanName = onboardCompany.trim() || "Summit Advisory Group";
    const tpl = INDUSTRY_TEMPLATES.find((t) => t.id === onboardTemplateId) || INDUSTRY_TEMPLATES[0];

    if (isLiveDb) {
      try {
        await completeOnboardingAction({
          companyName: cleanName,
          templateId: onboardTemplateId,
          syncDay: onboardSyncDay,
          syncTime: onboardSyncTime,
          leaders: onboardLeaders,
        });
        setOnboardingOpen(false);
        showToast(`Created "${cleanName}" in Neon Postgres! Reloading...`);
        window.location.reload();
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not create organization");
        return;
      }
    }

    const cleanLeaders = onboardLeaders
      .filter((l) => l.name.trim())
      .map((l, idx) => {
        const parts = l.name.trim().split(/\s+/);
        const initials = parts.map((p) => p[0]).join("").slice(0, 2).toUpperCase();
        return {
          id: `u-${Date.now()}-${idx}`,
          name: l.name.trim(),
          role: l.role.trim() || "Leader",
          initials: initials || "LT",
          color: AVATAR_COLORS[idx % AVATAR_COLORS.length],
        };
      });

    const newOrgId = `org-${Date.now()}`;
    const newKpis = tpl.kpis.map((k, idx) => ({
      id: `kpi-${Date.now()}-${idx}`,
      ownerId: cleanLeaders[idx % cleanLeaders.length].id,
      name: k.name,
      unit: k.unit,
      target: k.target,
      rule: k.rule,
      values: ["", "", "", ""] as (number | "")[],
    }));

    const newOrg: WorkspaceOrg = {
      id: newOrgId,
      name: cleanName,
      industry: tpl.label,
      syncSchedule: `${onboardSyncDay} · ${onboardSyncTime}`,
      checkedInUserIds: [],
      leaders: cleanLeaders,
      kpis: newKpis,
      priorities: [
        {
          id: `pri-${Date.now()}-1`,
          ownerId: cleanLeaders[0].id,
          theme: "Q1 Focus",
          title: `Establish weekly scorecard rhythm across all ${cleanLeaders.length} leaders`,
          health: "green",
          dueDate: "Mar 31",
          note: "Workspace launched — ready for first Monday check-in.",
          milestones: [
            { id: `ms-${Date.now()}-1`, title: "Confirm weekly KPI targets with each leader", done: true },
            { id: `ms-${Date.now()}-2`, title: "Complete first Monday Check-In before weekly sync", done: false },
          ],
        },
      ],
      blockers: [],
      actions: [],
    };

    setOrgs((prev) => [newOrg, ...prev]);
    setActiveOrgId(newOrgId);
    setActiveTab("scorecard");
    setOnboardingOpen(false);
    setOnboardStep(1);
    setOnboardCompany("");
    showToast(`Created "${cleanName}" with ${newKpis.length} starter KPIs!`);
  };

  const formatTimer = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  const recapText = useMemo(() => {
    const offKpis = activeOrg.kpis.filter((k) => isKpiHit(k.values[3], k.target, k.rule) === false);
    const offPri = activeOrg.priorities.filter((p) => p.health === "red" || p.health === "yellow");
    const openAct = activeOrg.actions.filter((a) => !a.done);
    return [
      `${activeOrg.name.toUpperCase()} — WEEKLY LEADERSHIP SYNC`,
      `Attendance: ${presentIds.length}/${activeOrg.leaders.length} leaders`,
      ``,
      `1. WEEKLY KPI SCORECARD: ${kpiStats.hit}/${kpiStats.total} On Target`,
      ...(offKpis.length
        ? offKpis.map(
            (k) =>
              `   - OFF TARGET: ${k.name} (${getLeader(k.ownerId).name}): ${formatMetric(k.values[3], k.unit)} vs ${formatMetric(k.target, k.unit)}`
          )
        : ["   - Every tracked KPI hit target!"]),
      ``,
      `2. 90-DAY PRIORITIES NEEDING ATTENTION (${offPri.length})`,
      ...(offPri.length
        ? offPri.map((p) => `   - [${p.health.toUpperCase()}] ${p.title} (${getLeader(p.ownerId).name}) — ${p.note}`)
        : ["   - All 90-day priorities are Green / On Track."]),
      ``,
      `3. DECISIONS MADE (${solvedBlockers.length})`,
      ...(solvedBlockers.length ? solvedBlockers.map((b) => `   - ${b.title} -> ${b.decision}`) : ["   - None logged yet."]),
      ``,
      `4. OPEN 7-DAY ACTION ITEMS (${openAct.length})`,
      ...(openAct.length ? openAct.map((a) => `   - [ ] ${a.title} (${getLeader(a.ownerId).name}, due ${a.dueDate})`) : ["   - All actions complete."]),
    ].join("\n");
  }, [activeOrg, presentIds, kpiStats, solvedBlockers]);

  const handleOpenRecap = async () => {
    setShowRecapModal(true);
    if (isLiveDb) {
      try {
        await saveSyncSessionAction({
          meetingDate: new Date().toISOString().slice(0, 10),
          attendeeIds: presentIds,
          durationMinutes: Math.max(1, Math.round((3600 - timerSeconds) / 60) || 60),
          recapMarkdown: recapText,
        });
      } catch {
        // Non-blocking recap archive
      }
    }
  };

  const copyRecap = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(recapText).then(
        () => showToast("Meeting recap copied"),
        () => showToast("Select and copy the recap text")
      );
    }
  };

  const myKpis = activeOrg.kpis.filter((k) => k.ownerId === activeLeader.id);
  const myPriorities = activeOrg.priorities.filter((p) => p.ownerId === activeLeader.id);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Subtle Live DB vs Demo Mode Strip */}
      {!isLiveDb && (
        <div className="bg-indigo-950 text-indigo-100 text-[11px] px-4 py-1.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-indigo-300" />
            <span>
              <strong>Demo Mode:</strong> Add <code className="bg-indigo-900 px-1 rounded">DATABASE_URL</code> in <code className="bg-indigo-900 px-1 rounded">.env.local</code> to enable live Neon Postgres persistence & magic-link auth.
            </span>
          </span>
          <a href="/login" className="underline font-semibold hover:text-white shrink-0">
            Preview /login
          </a>
        </div>
      )}

      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/90 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            {/* Multi-Tenant Company Switcher */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Switch organization"
                    value={activeOrgId}
                    onChange={(e) => handleSwitchOrg(e.target.value)}
                    className="text-sm sm:text-base font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer pr-1"
                  >
                    {orgs.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setOnboardStep(1);
                      setOnboardingOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/70"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>+ New Company</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  {activeOrg.industry} · Sync: {activeOrg.syncSchedule}
                </p>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openCheckInDrawer}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Do My Weekly Check-In</span>
              </button>

              <button
                type="button"
                onClick={() => setOnlyMine((v) => !v)}
                className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  onlyMine ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Only Mine</span>
              </button>

              <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200 rounded-lg px-2 py-1">
                <span className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center ${activeLeader.color}`}>
                  {activeLeader.initials}
                </span>
                <select
                  aria-label="Active leader"
                  value={activeLeader.id}
                  onChange={(e) => setCurrentUserId(e.target.value)}
                  className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none cursor-pointer"
                >
                  {activeOrg.leaders.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              {isLiveDb && (
                <a
                  href="/api/auth/logout"
                  title="Sign out"
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* 4-Tab Hybrid Navigation */}
          <nav className="flex items-center gap-1 -mb-px overflow-x-auto" aria-label="Main views">
            <button
              type="button"
              onClick={() => setActiveTab("health")}
              className={`flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === "health"
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Owner Health</span>
              {healthItems.filter((i) => i.health === "red").length > 0 && (
                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                  {healthItems.filter((i) => i.health === "red").length} red
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("scorecard")}
              className={`flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === "scorecard"
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Weekly Scorecard</span>
              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {kpiStats.hit}/{kpiStats.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("priorities")}
              className={`flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === "priorities"
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <Target className="w-4 h-4" />
              <span>90-Day Priorities</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("sync")}
              className={`ml-auto flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                activeTab === "sync"
                  ? "border-slate-900 text-slate-900 bg-slate-100/70 rounded-t-lg"
                  : "border-transparent text-indigo-700 hover:bg-indigo-50/70 rounded-t-lg"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>Weekly Sync</span>
              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-slate-900 text-white">
                60m
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* TAB 1: OWNER HEALTH OVERVIEW */}
        {activeTab === "health" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Owner Health Overview</h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Spot stalled priorities and missed weekly numbers in 10 seconds across {activeOrg.name}.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs">
                <Users className="w-4 h-4 text-indigo-600" />
                <span className="font-semibold text-slate-800">
                  {activeOrg.checkedInUserIds.length}/{activeOrg.leaders.length} leaders checked in this week
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              {(
                [
                  { key: "red", title: "Red · Stalled / Missed Target", icon: AlertTriangle },
                  { key: "yellow", title: "Yellow · Caution / Watch", icon: AlertCircle },
                  { key: "green", title: "Green · On Track", icon: CheckCircle2 },
                ] as const
              ).map((col) => {
                const Icon = col.icon;
                const list = healthItems.filter((i) => i.health === col.key);
                const meta = HEALTH_META[col.key];
                return (
                  <div key={col.key} className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
                    <div className={`px-4 py-3 border-b flex items-center justify-between ${meta.header}`}>
                      <span className="flex items-center gap-2 text-sm font-bold">
                        <Icon className="w-4 h-4" />
                        {col.title}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white/80">{list.length}</span>
                    </div>
                    <div className="p-3.5 space-y-2.5">
                      {list.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-6">Nothing in this column.</p>
                      ) : (
                        list.map((item) => {
                          const owner = getLeader(item.ownerId);
                          return (
                            <div key={`${item.kind}-${item.id}`} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                    item.kind === "kpi" ? "bg-rose-100 text-rose-800" : "bg-indigo-100 text-indigo-800"
                                  }`}
                                >
                                  {item.kind === "kpi" ? "Weekly KPI Miss" : "90-Day Priority"}
                                </span>
                                {item.kind === "priority" && (
                                  <div className="flex items-center gap-1">
                                    {(["red", "yellow", "green"] as const).map((c) => (
                                      <button
                                        key={c}
                                        type="button"
                                        onClick={() => setPriorityHealth(item.id, c)}
                                        className={`w-3 h-3 rounded-full ${HEALTH_META[c].dot} ${
                                          item.health === c ? "ring-2 ring-offset-1 ring-slate-800" : "opacity-25 hover:opacity-75"
                                        }`}
                                        title={`Set ${HEALTH_META[c].label}`}
                                      />
                                    ))}
                                  </div>
                                )}
                              </div>
                              <h4 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h4>
                              <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                              <div className="pt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                  <span className={`w-4 h-4 rounded-full text-[8px] font-bold flex items-center justify-center ${owner.color}`}>
                                    {owner.initials}
                                  </span>
                                  {owner.name}
                                </span>
                                {col.key === "red" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      flagToBlockers(
                                        item.title,
                                        item.ownerId,
                                        item.kind === "kpi" ? "KPI Miss" : "Priority",
                                        item.detail
                                      )
                                    }
                                    className="text-rose-700 font-semibold hover:underline inline-flex items-center gap-1"
                                  >
                                    <Flag className="w-3 h-3" />
                                    Discuss
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: WEEKLY KPI SCORECARD */}
        {activeTab === "scorecard" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Weekly KPI Scorecard</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Click any number to edit inline, or click <strong>Do My Weekly Check-In</strong> above for guided entry.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                      <th className="py-3 pl-5 pr-3">Leader</th>
                      <th className="py-3 px-3">Weekly Metric</th>
                      <th className="py-3 px-3 text-right">Target</th>
                      {weekSlots.map((w, i) => (
                        <th key={w.iso} className={`py-3 px-3 text-right ${i === 3 ? "bg-indigo-50/70 text-indigo-800" : ""}`}>
                          {i === 3 ? `${w.label} (Now)` : w.label}
                        </th>
                      ))}
                      <th className="py-3 pl-3 pr-5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {(onlyMine ? myKpis : activeOrg.kpis).map((k) => {
                      const owner = getLeader(k.ownerId);
                      const latestHit = isKpiHit(k.values[3], k.target, k.rule);
                      return (
                        <tr key={k.id} className="hover:bg-slate-50/50">
                          <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-2">
                              <span className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center ${owner.color}`}>
                                {owner.initials}
                              </span>
                              <span className="font-medium text-slate-800">{owner.name.split(" ")[0]}</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 font-medium text-slate-900">{k.name}</td>
                          <td className="py-3 px-3 text-right text-slate-500 font-medium whitespace-nowrap">
                            {k.rule === "lte" ? "≤ " : "≥ "}
                            {formatMetric(k.target, k.unit)}
                          </td>
                          {k.values.map((v, wIdx) => {
                            const hit = isKpiHit(v, k.target, k.rule);
                            const isEd = editingCell && editingCell.kpiId === k.id && editingCell.weekIdx === wIdx;
                            const cls =
                              hit === true
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : hit === false
                                ? "bg-rose-50 text-rose-800 border-rose-200"
                                : "bg-slate-50 text-slate-400 border-slate-200";
                            return (
                              <td key={wIdx} className={`py-2.5 px-2 text-right ${wIdx === 3 ? "bg-indigo-50/30" : ""}`}>
                                {isEd ? (
                                  <input
                                    type="number"
                                    step="any"
                                    autoFocus
                                    value={editingVal}
                                    onChange={(e) => setEditingVal(e.target.value)}
                                    onBlur={commitKpiCell}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") commitKpiCell();
                                      if (e.key === "Escape") setEditingCell(null);
                                    }}
                                    className="w-24 text-right px-2 py-1 text-sm font-semibold bg-white border-2 border-indigo-500 rounded-lg focus:outline-none"
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCell({ kpiId: k.id, weekIdx: wIdx });
                                      setEditingVal(v === "" ? "" : String(v));
                                    }}
                                    className={`min-w-[74px] px-2.5 py-1.5 rounded-lg border text-sm font-semibold ${cls}`}
                                  >
                                    {formatMetric(v, k.unit)}
                                  </button>
                                )}
                              </td>
                            );
                          })}
                          <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                            {latestHit === false ? (
                              <button
                                type="button"
                                onClick={() =>
                                  flagToBlockers(
                                    `${k.name} missed target (${formatMetric(k.values[3], k.unit)} vs ${formatMetric(k.target, k.unit)})`,
                                    k.ownerId,
                                    "KPI Miss",
                                    "Flagged from Weekly Scorecard"
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                              >
                                <Flag className="w-3 h-3" />
                                Flag Blocker
                              </button>
                            ) : latestHit === true ? (
                              <span className="text-xs font-semibold text-emerald-600">On Target</span>
                            ) : (
                              <span className="text-xs text-slate-400">Pending</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: 90-DAY PRIORITIES + MILESTONES */}
        {activeTab === "priorities" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">90-Day Priorities & Milestones</h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Each quarterly priority includes a lightweight milestone checklist so progress is concrete, not guesswork.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(onlyMine ? myPriorities : activeOrg.priorities).map((pri) => {
                const owner = getLeader(pri.ownerId);
                const pct = milestonePct(pri.milestones);
                const isOpen = expandedPriorityIds.includes(pri.id);
                return (
                  <div key={pri.id} className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center ${owner.color}`}>
                          {owner.initials}
                        </span>
                        <span className="text-xs font-semibold text-slate-700">{owner.name}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">{pri.theme}</span>
                      </div>
                      <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                        {(["green", "yellow", "red"] as const).map((h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setPriorityHealth(pri.id, h)}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              pri.health === h ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            {HEALTH_META[h].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{pri.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{pri.note}</p>

                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedPriorityIds((prev) =>
                            prev.includes(pri.id) ? prev.filter((id) => id !== pri.id) : [...prev, pri.id]
                          )
                        }
                        className="w-full flex items-center justify-between text-xs font-semibold text-slate-700 hover:text-indigo-700"
                      >
                        <span className="flex items-center gap-1.5">
                          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          Milestones ({pri.milestones.filter((m) => m.done).length}/{pri.milestones.length})
                        </span>
                        <span>{pct}%</span>
                      </button>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>

                      {isOpen && (
                        <div className="pt-2 space-y-1.5">
                          {pri.milestones.map((m) => (
                            <label key={m.id} className="flex items-center gap-2 text-xs cursor-pointer py-1">
                              <input
                                type="checkbox"
                                checked={m.done}
                                onChange={() => toggleMilestone(pri.id, m.id)}
                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              <span className={m.done ? "line-through text-slate-400" : "text-slate-800"}>{m.title}</span>
                            </label>
                          ))}
                          <div className="flex gap-1.5 pt-1">
                            <input
                              type="text"
                              value={newMilestoneText[pri.id] || ""}
                              onChange={(e) => setNewMilestoneText((p) => ({ ...p, [pri.id]: e.target.value }))}
                              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addMilestone(pri.id))}
                              placeholder="Add a milestone..."
                              className="flex-1 text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => addMilestone(pri.id)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: WEEKLY SYNC VIEW */}
        {activeTab === "sync" && (
          <div className="space-y-5">
            <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                    <Sparkles className="w-3 h-3" /> 60-Minute Weekly Sync
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold mt-1">{activeOrg.name} — Leadership Meeting</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5">
                    <span className="font-mono text-base font-bold w-14 text-center">{formatTimer(timerSeconds)}</span>
                    <button type="button" onClick={() => setTimerRunning((r) => !r)} className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500">
                      {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSeconds(3600);
                      }}
                      className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenRecap}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-slate-100"
                  >
                    <Copy className="w-3.5 h-3.5" /> Finish & Copy Recap
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {MEETING_SEGMENTS.map((seg, i) => (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => setActiveSegment(seg.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                        activeSegment === seg.id ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {i + 1}. {seg.label} ({seg.mins}m)
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400">
                    In room ({presentIds.length}/{activeOrg.leaders.length}):
                  </span>
                  <div className="flex -space-x-1">
                    {activeOrg.leaders.map((l) => {
                      const here = presentIds.includes(l.id);
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() =>
                            setPresentIds((p) => (p.includes(l.id) ? p.filter((x) => x !== l.id) : [...p, l.id]))
                          }
                          className={`w-7 h-7 rounded-full text-[10px] font-bold border-2 border-slate-900 ${
                            here ? l.color : "bg-slate-700 text-slate-400 opacity-40"
                          }`}
                          title={l.name}
                        >
                          {l.initials}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 space-y-5">
                <div className="bg-white rounded-2xl border border-slate-200/85 p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900">Off-Target KPIs ({kpiStats.miss})</h3>
                  {activeOrg.kpis.filter((k) => isKpiHit(k.values[3], k.target, k.rule) === false).length === 0 ? (
                    <p className="text-xs text-emerald-700 bg-emerald-50 rounded-xl p-3 font-medium">
                      All weekly KPIs hit target!
                    </p>
                  ) : (
                    activeOrg.kpis
                      .filter((k) => isKpiHit(k.values[3], k.target, k.rule) === false)
                      .map((k) => (
                        <div
                          key={k.id}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50/70 border border-rose-200/80 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">{k.name}</p>
                            <p className="text-slate-500">
                              {getLeader(k.ownerId).name} · Target {formatMetric(k.target, k.unit)}
                            </p>
                          </div>
                          <span className="font-bold text-rose-800 bg-rose-100 px-2 py-1 rounded-lg">
                            {formatMetric(k.values[3], k.unit)}
                          </span>
                        </div>
                      ))
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/85 p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-indigo-600" /> 7-Day Action Items
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {activeOrg.actions.map((act) => (
                      <label key={act.id} className="py-2 flex items-center gap-2.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={act.done}
                          onChange={() => handleToggleActionItem(act.id)}
                          className="rounded border-slate-300 text-emerald-600"
                        />
                        <span className={`flex-1 ${act.done ? "line-through text-slate-400" : "text-slate-800 font-medium"}`}>
                          {act.title}
                        </span>
                        <span className="text-slate-400 shrink-0">
                          {getLeader(act.ownerId).name.split(" ")[0]} · {act.dueDate}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 space-y-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquareWarning className="w-4 h-4 text-amber-600" /> Solve Blockers & Decisions ({openBlockers.length})
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newBlockerInput.trim()) return;
                    flagToBlockers(newBlockerInput.trim(), activeLeader.id, "Sync", "");
                    setNewBlockerInput("");
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={newBlockerInput}
                    onChange={(e) => setNewBlockerInput(e.target.value)}
                    placeholder="Drop a blocker to solve in this meeting..."
                    className="flex-1 text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none"
                  />
                  <button type="submit" className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
                    + Add
                  </button>
                </form>

                <div className="space-y-3">
                  {openBlockers.length === 0 ? (
                    <p className="text-xs text-emerald-700 bg-emerald-50 rounded-xl p-4 text-center font-medium">
                      All blockers solved for this week!
                    </p>
                  ) : (
                    openBlockers.map((blk, i) => (
                      <div key={blk.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <div>
                            <h4 className="text-sm font-bold text-slate-900 leading-snug">{blk.title}</h4>
                            {blk.notes && <p className="text-xs text-slate-600 mt-1">{blk.notes}</p>}
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => {
                              setSolvingBlocker(blk);
                              setSolveForm({
                                decision: "",
                                createAction: true,
                                actionTitle: `Resolve: ${blk.title.slice(0, 64)}`,
                                actionOwner: blk.ownerId,
                                dueDate: "Jan 5",
                              });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                          >
                            Solve → 7-Day Action <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* GUIDED MONDAY CHECK-IN DRAWER */}
      {checkInOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-600">
                  Step {checkInStep} of 3 · Guided Weekly Check-In
                </p>
                <h3 className="text-base font-bold text-slate-900">{activeLeader.name}</h3>
              </div>
              <button type="button" onClick={() => setCheckInOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {checkInStep === 1 && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600">
                    Enter your weekly numbers for {weekSlots[3]?.label || "this week"}. Targets update green/red automatically.
                  </p>
                  {myKpis.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No KPIs assigned to {activeLeader.name} yet.</p>
                  ) : (
                    myKpis.map((k) => {
                      const val = checkInKpiDraft[k.id] ?? "";
                      const hit = isKpiHit(val === "" ? "" : Number(val), k.target, k.rule);
                      return (
                        <div key={k.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900">{k.name}</span>
                            <span className="text-slate-500">
                              Target: {k.rule === "lte" ? "≤" : "≥"} {formatMetric(k.target, k.unit)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              step="any"
                              value={val}
                              onChange={(e) => setCheckInKpiDraft((d) => ({ ...d, [k.id]: e.target.value }))}
                              className="flex-1 px-3 py-2 text-sm font-bold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                            />
                            <span
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                                hit === true
                                  ? "bg-emerald-100 text-emerald-800"
                                  : hit === false
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-slate-200 text-slate-500"
                              }`}
                            >
                              {hit === true ? "On Target" : hit === false ? "Off Target" : "—"}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {checkInStep === 2 && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600">
                    Check off completed milestones, pick your traffic-light status, and leave a brief 2-sentence note.
                  </p>
                  {myPriorities.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No 90-day priorities assigned to {activeLeader.name} yet.</p>
                  ) : (
                    myPriorities.map((p) => (
                      <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                        <p className="text-sm font-bold text-slate-900 leading-snug">{p.title}</p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(["green", "yellow", "red"] as const).map((h) => (
                            <button
                              key={h}
                              type="button"
                              onClick={() => setPriorityHealth(p.id, h)}
                              className={`py-1.5 rounded-lg text-xs font-semibold border ${
                                p.health === h ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200"
                              }`}
                            >
                              {HEALTH_META[h].label}
                            </button>
                          ))}
                        </div>
                        <div className="space-y-1">
                          {p.milestones.map((m) => (
                            <label key={m.id} className="flex items-center gap-2 text-xs cursor-pointer">
                              <input
                                type="checkbox"
                                checked={m.done}
                                onChange={() => toggleMilestone(p.id, m.id)}
                                className="rounded border-slate-300 text-indigo-600"
                              />
                              <span className={m.done ? "line-through text-slate-400" : "text-slate-700"}>{m.title}</span>
                            </label>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          value={p.note}
                          onChange={(e) => updatePriorityNote(p.id, e.target.value)}
                          placeholder="Brief 2-sentence status update..."
                          className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg focus:outline-none"
                        />
                      </div>
                    ))
                  )}
                </div>
              )}

              {checkInStep === 3 && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">
                    Optional: Is anything stuck that you want the leadership team to solve during {activeOrg.syncSchedule}?
                  </p>
                  <textarea
                    rows={4}
                    value={checkInBlocker}
                    onChange={(e) => setCheckInBlocker(e.target.value)}
                    placeholder="e.g., Need decision on contractor budget before Friday (leave blank if nothing is stuck)"
                    className="w-full text-sm p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
              )}
            </div>

            <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                type="button"
                onClick={() => (checkInStep > 1 ? setCheckInStep((s) => s - 1) : setCheckInOpen(false))}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70"
              >
                {checkInStep > 1 ? "Back" : "Cancel"}
              </button>
              {checkInStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setCheckInStep((s) => s + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Next Step <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishCheckIn}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <Check className="w-3.5 h-3.5" /> Complete Check-In
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3-STEP SELF-SERVE SAAS ONBOARDING WIZARD */}
      {onboardingOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                  Self-Serve SaaS Setup · Step {onboardStep} of 3
                </p>
                <h3 className="text-base font-bold mt-0.5">Launch a New Company Workspace</h3>
              </div>
              <button type="button" onClick={() => setOnboardingOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
              {onboardStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Company Name</label>
                    <input
                      type="text"
                      value={onboardCompany}
                      onChange={(e) => setOnboardCompany(e.target.value)}
                      placeholder="e.g., Harbor Dental Group, Summit CPA, Apex Logistics"
                      className="w-full text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-700 mb-2">Pick an Industry Starter Pack (pre-loads editable KPIs)</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {INDUSTRY_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setOnboardTemplateId(tpl.id)}
                          className={`text-left p-3 rounded-xl border transition-all ${
                            onboardTemplateId === tpl.id
                              ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                              : "border-slate-200 hover:border-slate-300 bg-white"
                          }`}
                        >
                          <p className="text-xs font-bold text-slate-900">{tpl.label}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{tpl.desc}</p>
                          <p className="text-[10px] font-semibold text-indigo-700 mt-1">
                            {tpl.kpis.length ? `${tpl.kpis.length} starter KPIs` : "Empty workspace"}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {onboardStep === 2 && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">Invite your leadership team (magic-link sign-in, no passwords to forget).</p>
                  {onboardLeaders.map((l, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={l.name}
                        onChange={(e) => setOnboardLeaders((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                        placeholder="Full Name"
                        className="text-xs px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={l.role}
                        onChange={(e) => setOnboardLeaders((prev) => prev.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))}
                        placeholder="Department"
                        className="text-xs px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                      <input
                        type="email"
                        value={l.email}
                        onChange={(e) => setOnboardLeaders((prev) => prev.map((x, i) => (i === idx ? { ...x, email: e.target.value } : x)))}
                        placeholder="Email"
                        className="text-xs px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOnboardLeaders((prev) => [...prev, { name: "", role: "", email: "" }])}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    + Add Another Leader
                  </button>
                </div>
              )}

              {onboardStep === 3 && (
                <div className="space-y-4">
                  <p className="text-xs text-slate-600">
                    When does your team hold its 60-minute Weekly Sync? We automatically send check-in reminders the day before.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Weekly Sync Day</label>
                      <select
                        value={onboardSyncDay}
                        onChange={(e) => setOnboardSyncDay(e.target.value)}
                        className="w-full text-sm px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                      >
                        {["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays"].map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                      <select
                        value={onboardSyncTime}
                        onChange={(e) => setOnboardSyncTime(e.target.value)}
                        className="w-full text-sm px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                      >
                        {["8:00 AM", "9:00 AM", "10:00 AM", "1:00 PM", "2:00 PM"].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <strong>Ready to launch:</strong> {onboardCompany.trim() || "Summit Advisory Group"} ·{" "}
                    {(INDUSTRY_TEMPLATES.find((t) => t.id === onboardTemplateId) || INDUSTRY_TEMPLATES[0]).label} ·{" "}
                    {onboardLeaders.filter((l) => l.name.trim()).length} leaders
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-between">
              <button
                type="button"
                onClick={() => (onboardStep > 1 ? setOnboardStep((s) => s - 1) : setOnboardingOpen(false))}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70"
              >
                {onboardStep > 1 ? "Back" : "Cancel"}
              </button>
              {onboardStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setOnboardStep((s) => s + 1)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700"
                >
                  Continue →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={completeOnboarding}
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Launch Workspace
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SOLVE BLOCKER MODAL */}
      {solvingBlocker && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <h3 className="text-base font-bold text-slate-900">Solve: {solvingBlocker.title}</h3>
              <button type="button" onClick={() => setSolvingBlocker(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSolveConfirm} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Decision Made</label>
                <textarea
                  rows={2}
                  value={solveForm.decision}
                  onChange={(e) => setSolveForm((f) => ({ ...f, decision: e.target.value }))}
                  className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  placeholder="What did the team agree to do?"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-indigo-900">
                <input
                  type="checkbox"
                  checked={solveForm.createAction}
                  onChange={(e) => setSolveForm((f) => ({ ...f, createAction: e.target.checked }))}
                />
                Convert into a 7-Day Action Item
              </label>
              {solveForm.createAction && (
                <div className="space-y-2 p-3 rounded-xl bg-indigo-50/60 border border-indigo-100">
                  <input
                    type="text"
                    required
                    value={solveForm.actionTitle}
                    onChange={(e) => setSolveForm((f) => ({ ...f, actionTitle: e.target.value }))}
                    className="w-full text-sm px-3 py-2 bg-white border border-slate-200 rounded-lg"
                  />
                  <select
                    value={solveForm.actionOwner}
                    onChange={(e) => setSolveForm((f) => ({ ...f, actionOwner: e.target.value }))}
                    className="w-full text-xs px-2.5 py-2 bg-white border border-slate-200 rounded-lg"
                  >
                    {activeOrg.leaders.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setSolvingBlocker(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white">
                  Save & Assign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MEETING RECAP MODAL */}
      {showRecapModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Weekly Sync Recap</h3>
              <button type="button" onClick={() => setShowRecapModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <pre className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl p-4 whitespace-pre-wrap max-h-80 overflow-y-auto">
              {recapText}
            </pre>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowRecapModal(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                Close
              </button>
              <button
                type="button"
                onClick={copyRecap}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Recap
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
