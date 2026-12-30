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
  Plus,
  Pencil,
  Trash2,
  Hash,
  UserPlus,
  LayoutGrid,
} from "lucide-react";
import type { WorkspaceOrg, WorkspacePriority, WorkspaceKpi, WeekSlot } from "@/lib/workspace-data";
import {
  upsertKpiEntryAction,
  createKpiAction,
  updateKpiAction,
  deleteKpiAction,
  toggleMilestoneAction,
  addMilestoneAction,
  updatePriorityHealthAction,
  createPriorityAction,
  updatePriorityAction,
  deletePriorityAction,
  createBlockerAction,
  solveBlockerAction,
  toggleActionItemAction,
  createActionItemAction,
  submitMondayCheckInAction,
  completeOnboardingAction,
  switchOrganizationAction,
  saveSyncSessionAction,
  addTeamMemberAction,
  removeTeamMemberAction,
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
] as const;

type SegmentId = (typeof MEETING_SEGMENTS)[number]["id"] | "all";

const DEMO_ORGS: WorkspaceOrg[] = [
  {
    id: "org-agency",
    name: "Northstar Digital Agency",
    industry: "Agency & Professional Services",
    syncSchedule: "Tuesdays · 9:00 AM",
    checkedInUserIds: ["alex", "jordan", "priya", "marcus"],
    leaders: [
      { id: "alex", name: "Alex Rivera", email: "alex@northstar.co", role: "Founder & Managing Partner", memberRole: "owner", initials: "AR", color: AVATAR_COLORS[0] },
      { id: "jordan", name: "Jordan Patel", email: "jordan@northstar.co", role: "Operations Director", memberRole: "leader", initials: "JP", color: AVATAR_COLORS[1] },
      { id: "priya", name: "Priya Nair", email: "priya@northstar.co", role: "Client Success Lead", memberRole: "leader", initials: "PN", color: AVATAR_COLORS[2] },
      { id: "marcus", name: "Marcus Cole", email: "marcus@northstar.co", role: "Finance & Billing", memberRole: "leader", initials: "MC", color: AVATAR_COLORS[3] },
      { id: "claire", name: "Claire Bennett", email: "claire@northstar.co", role: "Sales & New Business", memberRole: "leader", initials: "CB", color: AVATAR_COLORS[4] },
    ],
    kpis: [
      { id: "a-kpi-1", ownerId: "alex", name: "Weekly Billable Revenue", unit: "currency", target: 48000, rule: "gte", values: [49200, 47100, 51400, 50800] },
      { id: "a-kpi-2", ownerId: "jordan", name: "Team Billable Utilization", unit: "percent", target: 78, rule: "gte", values: [81, 79, 76, 73] },
      { id: "a-kpi-3", ownerId: "priya", name: "Active Retainer Retention", unit: "percent", target: 95, rule: "gte", values: [96, 96, 97, 97] },
      { id: "a-kpi-4", ownerId: "marcus", name: "Overdue Invoices (>30 Days)", unit: "currency", target: 8000, rule: "lte", values: [6400, 7200, 9100, 12400] },
      { id: "a-kpi-5", ownerId: "claire", name: "Qualified Proposals Sent", unit: "number", target: 6, rule: "gte", values: [7, 5, 8, ""] },
    ],
    priorities: [
      {
        id: "a-pri-1",
        ownerId: "claire",
        theme: "Predictable Growth",
        title: "Generate 90 qualified leads from referral partners & LinkedIn",
        health: "yellow",
        dueDate: "Mar 31",
        note: "34 leads generated so far; launching 2 new partner webinars next week to accelerate.",
        progressMode: "metric",
        currentValue: 34,
        targetValue: 90,
        unitLabel: "qualified leads",
        milestones: [],
      },
      {
        id: "a-pri-2",
        ownerId: "alex",
        theme: "Team & Capacity",
        title: "Hire Senior Paid Media Strategist before Q1 client launches",
        health: "red",
        dueDate: "Feb 28",
        note: "Only 2 strong applicants from job boards. Shifting to direct LinkedIn outreach and team referrals.",
        progressMode: "milestones",
        currentValue: 0,
        targetValue: null,
        unitLabel: "",
        milestones: [
          { id: "am-1", title: "Finalize role scorecard & salary band", done: true },
          { id: "am-2", title: "Interview 5 qualified candidates", done: false },
          { id: "am-3", title: "Extend offer & start onboarding", done: false },
        ],
      },
      {
        id: "a-pri-3",
        ownerId: "jordan",
        theme: "Operational Rhythm",
        title: "Standardize client kickoff checklist across all 3 delivery pods",
        health: "green",
        dueDate: "Feb 15",
        note: "SOP approved and pod leads trained; auditing first 5 client kickoffs.",
        progressMode: "milestones",
        currentValue: 0,
        targetValue: null,
        unitLabel: "",
        milestones: [
          { id: "am-4", title: "Write 10-step onboarding SOP", done: true },
          { id: "am-5", title: "Train all 3 pod leads on weekly scope guardrails", done: true },
          { id: "am-6", title: "Audit first 5 new client kickoffs", done: false },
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

function priorityProgressPct(pri: WorkspacePriority): number {
  if (pri.progressMode === "metric") {
    const target = Number(pri.targetValue ?? 0);
    const current = Number(pri.currentValue ?? 0);
    if (!Number.isFinite(target) || target <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((current / target) * 100)));
  }
  if (!pri.milestones || pri.milestones.length === 0) return pri.health === "done" ? 100 : 0;
  return Math.round((pri.milestones.filter((m) => m.done).length / pri.milestones.length) * 100);
}

function priorityProgressSummary(pri: WorkspacePriority): string {
  const pct = priorityProgressPct(pri);
  if (pri.progressMode === "metric" && pri.targetValue) {
    const unit = pri.unitLabel ? ` ${pri.unitLabel}` : "";
    return `${pri.currentValue.toLocaleString("en-US")} / ${pri.targetValue.toLocaleString("en-US")}${unit} (${pct}%)`;
  }
  const doneCount = pri.milestones.filter((m) => m.done).length;
  return `${doneCount}/${pri.milestones.length} steps (${pct}%)`;
}

const HEALTH_META = {
  red: { label: "Stalled", dot: "bg-rose-500", badge: "bg-rose-100 text-rose-800", header: "bg-rose-50 text-rose-900 border-rose-200" },
  yellow: { label: "Caution", dot: "bg-amber-500", badge: "bg-amber-100 text-amber-800", header: "bg-amber-50 text-amber-900 border-amber-200" },
  green: { label: "On Track", dot: "bg-emerald-500", badge: "bg-emerald-100 text-emerald-800", header: "bg-emerald-50 text-emerald-900 border-emerald-200" },
  done: { label: "Done", dot: "bg-slate-600", badge: "bg-slate-200 text-slate-800", header: "bg-slate-100 text-slate-800 border-slate-200" },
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
  const [signedInUserId] = useState<string>(initialUserId || startingOrgs[0].leaders[0]?.id || "");

  // Clear, unified team filter: "all" shows entire team; a userId filters to that specific leader
  const [ownerFilter, setOwnerFilter] = useState<string>("all");

  // Inline KPI cell editing
  const [editingCell, setEditingCell] = useState<{ kpiId: string; weekIdx: number } | null>(null);
  const [editingVal, setEditingVal] = useState("");

  // Inline quick numeric priority editing
  const [editingMetricPriId, setEditingMetricPriId] = useState<string | null>(null);
  const [editingMetricVal, setEditingMetricVal] = useState("");

  // Expanded milestones
  const [expandedPriorityIds, setExpandedPriorityIds] = useState<string[]>(
    startingOrgs[0]?.priorities.map((p) => p.id) || []
  );
  const [newMilestoneText, setNewMilestoneText] = useState<Record<string, string>>({});
  const [newBlockerInput, setNewBlockerInput] = useState("");

  // Add Action Item inline form (Weekly Sync)
  const [newActionTitle, setNewActionTitle] = useState("");
  const [newActionOwnerId, setNewActionOwnerId] = useState("");
  const [newActionDueDate, setNewActionDueDate] = useState("Next Week");

  // Add / Edit KPI Modal
  const [kpiModalOpen, setKpiModalOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState<WorkspaceKpi | null>(null);
  const [kpiForm, setKpiForm] = useState<{
    name: string;
    ownerId: string;
    unit: "currency" | "percent" | "number";
    target: string;
    rule: "gte" | "lte";
  }>({ name: "", ownerId: "", unit: "number", target: "", rule: "gte" });

  // Add / Update Priority Modal
  const [priorityModalOpen, setPriorityModalOpen] = useState(false);
  const [editingPriority, setEditingPriority] = useState<WorkspacePriority | null>(null);
  const [priorityForm, setPriorityForm] = useState<{
    title: string;
    ownerId: string;
    theme: string;
    dueDate: string;
    health: "green" | "yellow" | "red" | "done";
    note: string;
    progressMode: "metric" | "milestones";
    currentValue: string;
    targetValue: string;
    unitLabel: string;
    initialSteps: string;
  }>({
    title: "",
    ownerId: "",
    theme: "Growth",
    dueDate: "Mar 31",
    health: "green",
    note: "",
    progressMode: "metric",
    currentValue: "0",
    targetValue: "90",
    unitLabel: "leads",
    initialSteps: "",
  });

  // Team Management Modal
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [newMemberForm, setNewMemberForm] = useState({ fullName: "", email: "", jobTitle: "" });

  // Guided Monday Check-In Drawer
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInStep, setCheckInStep] = useState(1);
  const [checkInKpiDraft, setCheckInKpiDraft] = useState<Record<string, string>>({});
  const [checkInMetricDraft, setCheckInMetricDraft] = useState<Record<string, string>>({});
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
    dueDate: "Next Week",
  });

  // Weekly Sync State
  const [timerSeconds, setTimerSeconds] = useState(3600);
  const [timerRunning, setTimerRunning] = useState(false);
  const [activeSegment, setActiveSegment] = useState<SegmentId>("checkin");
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

  const signedInLeader = useMemo(
    () => activeOrg.leaders.find((l) => l.id === signedInUserId) || activeOrg.leaders[0],
    [activeOrg, signedInUserId]
  );

  useEffect(() => {
    setPresentIds(activeOrg.leaders.map((l) => l.id));
    setOwnerFilter("all");
    if (activeOrg.leaders[0]) {
      setNewActionOwnerId(activeOrg.leaders[0].id);
    }
  }, [activeOrgId, activeOrg.leaders]);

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
    activeOrg.leaders[0] || {
      id: "",
      name: "Team",
      email: "",
      role: "Leader",
      memberRole: "leader",
      initials: "LT",
      color: AVATAR_COLORS[0],
    };

  const currentWeekIso = weekSlots[weekSlots.length - 1]?.iso || "2026-12-28";

  // Filtered collections based on ownerFilter ("all" or specific leader id)
  const visibleKpis = useMemo(
    () => (ownerFilter === "all" ? activeOrg.kpis : activeOrg.kpis.filter((k) => k.ownerId === ownerFilter)),
    [activeOrg.kpis, ownerFilter]
  );

  const visiblePriorities = useMemo(
    () =>
      ownerFilter === "all"
        ? activeOrg.priorities
        : activeOrg.priorities.filter((p) => p.ownerId === ownerFilter),
    [activeOrg.priorities, ownerFilter]
  );

  const kpiStats = useMemo(() => {
    let hit = 0;
    let miss = 0;
    let pending = 0;
    activeOrg.kpis.forEach((k) => {
      const s = isKpiHit(k.values[3], k.target, k.rule);
      if (s === true) hit += 1;
      else if (s === false) miss += 1;
      else pending += 1;
    });
    return { hit, miss, pending, total: activeOrg.kpis.length };
  }, [activeOrg.kpis]);

  const missingThisWeekKpis = useMemo(
    () => visibleKpis.filter((k) => isKpiHit(k.values[3], k.target, k.rule) === null),
    [visibleKpis]
  );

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
      priorityRef?: WorkspacePriority;
    }[] = [];

    visibleKpis.forEach((k) => {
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
    visiblePriorities.forEach((p) => {
      if (p.health === "done") return;
      items.push({
        id: p.id,
        kind: "priority",
        title: p.title,
        ownerId: p.ownerId,
        health: p.health,
        detail: `${priorityProgressSummary(p)}${p.note ? ` · ${p.note}` : ""}`,
        priorityRef: p,
      });
    });
    return items;
  }, [visibleKpis, visiblePriorities]);

  const myKpis = useMemo(
    () => activeOrg.kpis.filter((k) => k.ownerId === signedInLeader?.id),
    [activeOrg.kpis, signedInLeader]
  );
  const myPriorities = useMemo(
    () => activeOrg.priorities.filter((p) => p.ownerId === signedInLeader?.id),
    [activeOrg.priorities, signedInLeader]
  );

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

  // KPI CRUD
  const openAddKpiModal = () => {
    setEditingKpi(null);
    setKpiForm({
      name: "",
      ownerId: ownerFilter !== "all" ? ownerFilter : signedInLeader?.id || activeOrg.leaders[0]?.id || "",
      unit: "number",
      target: "",
      rule: "gte",
    });
    setKpiModalOpen(true);
  };

  const openEditKpiModal = (kpi: WorkspaceKpi) => {
    setEditingKpi(kpi);
    setKpiForm({
      name: kpi.name,
      ownerId: kpi.ownerId,
      unit: kpi.unit,
      target: String(kpi.target),
      rule: kpi.rule,
    });
    setKpiModalOpen(true);
  };

  const handleSaveKpi = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = kpiForm.name.trim();
    const targetNum = Number(kpiForm.target);
    if (!cleanName || Number.isNaN(targetNum)) {
      showToast("Enter a metric name and numeric target");
      return;
    }
    const ownerId = kpiForm.ownerId || signedInLeader.id;

    if (editingKpi) {
      const kpiId = editingKpi.id;
      updateActiveOrg((org) => ({
        ...org,
        kpis: org.kpis.map((k) =>
          k.id === kpiId
            ? { ...k, name: cleanName, ownerId, unit: kpiForm.unit, target: targetNum, rule: kpiForm.rule }
            : k
        ),
      }));
      setKpiModalOpen(false);
      if (isLiveDb) {
        try {
          await updateKpiAction({
            kpiId,
            name: cleanName,
            ownerId,
            unitType: kpiForm.unit,
            targetValue: targetNum,
            rule: kpiForm.rule,
          });
          showToast("KPI updated");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Failed to update KPI");
        }
      } else {
        showToast("KPI updated");
      }
    } else {
      const tempId = `kpi-${Date.now()}`;
      updateActiveOrg((org) => ({
        ...org,
        kpis: [
          ...org.kpis,
          {
            id: tempId,
            ownerId,
            name: cleanName,
            unit: kpiForm.unit,
            target: targetNum,
            rule: kpiForm.rule,
            values: ["", "", "", ""],
          },
        ],
      }));
      setKpiModalOpen(false);
      if (isLiveDb) {
        try {
          const res = await createKpiAction({
            name: cleanName,
            ownerId,
            unitType: kpiForm.unit,
            targetValue: targetNum,
            rule: kpiForm.rule,
          });
          updateActiveOrg((org) => ({
            ...org,
            kpis: org.kpis.map((k) => (k.id === tempId ? { ...k, id: res.id } : k)),
          }));
          showToast("New KPI added to Scorecard");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Failed to create KPI");
        }
      } else {
        showToast("New KPI added");
      }
    }
  };

  const handleDeleteKpi = async (kpiId: string) => {
    updateActiveOrg((org) => ({
      ...org,
      kpis: org.kpis.filter((k) => k.id !== kpiId),
    }));
    setKpiModalOpen(false);
    if (isLiveDb) {
      try {
        await deleteKpiAction(kpiId);
        showToast("KPI removed");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to remove KPI");
      }
    } else {
      showToast("KPI removed");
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
        showToast("Saved");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save KPI");
      }
    } else {
      showToast("Weekly number saved");
    }
  };

  // Priority CRUD + Partial Numeric Progress
  const openAddPriorityModal = () => {
    setEditingPriority(null);
    setPriorityForm({
      title: "",
      ownerId: ownerFilter !== "all" ? ownerFilter : signedInLeader?.id || activeOrg.leaders[0]?.id || "",
      theme: "Growth",
      dueDate: "Mar 31",
      health: "green",
      note: "",
      progressMode: "metric",
      currentValue: "0",
      targetValue: "90",
      unitLabel: "qualified leads",
      initialSteps: "",
    });
    setPriorityModalOpen(true);
  };

  const openEditPriorityModal = (pri: WorkspacePriority) => {
    setEditingPriority(pri);
    setPriorityForm({
      title: pri.title,
      ownerId: pri.ownerId,
      theme: pri.theme,
      dueDate: pri.dueDate,
      health: pri.health,
      note: pri.note,
      progressMode: pri.progressMode,
      currentValue: String(pri.currentValue ?? 0),
      targetValue: pri.targetValue !== null ? String(pri.targetValue) : "100",
      unitLabel: pri.unitLabel || "",
      initialSteps: "",
    });
    setPriorityModalOpen(true);
  };

  const handleSavePriority = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = priorityForm.title.trim();
    if (!cleanTitle) {
      showToast("Enter a priority title");
      return;
    }
    const ownerId = priorityForm.ownerId || signedInLeader.id;
    const currNum = Number(priorityForm.currentValue) || 0;
    const targetNum =
      priorityForm.progressMode === "metric" ? Math.max(1, Number(priorityForm.targetValue) || 100) : null;

    if (editingPriority) {
      const priId = editingPriority.id;
      updateActiveOrg((org) => ({
        ...org,
        priorities: org.priorities.map((p) =>
          p.id === priId
            ? {
                ...p,
                title: cleanTitle,
                ownerId,
                theme: priorityForm.theme.trim() || "Company Priorities",
                dueDate: priorityForm.dueDate.trim() || "Mar 31",
                health: priorityForm.health,
                note: priorityForm.note,
                progressMode: priorityForm.progressMode,
                currentValue: currNum,
                targetValue: targetNum,
                unitLabel: priorityForm.unitLabel.trim(),
              }
            : p
        ),
      }));
      setPriorityModalOpen(false);

      if (isLiveDb) {
        try {
          await updatePriorityAction({
            priorityId: priId,
            title: cleanTitle,
            ownerId,
            themeName: priorityForm.theme,
            dueDate: priorityForm.dueDate,
            health: priorityForm.health,
            statusNote: priorityForm.note,
            progressMode: priorityForm.progressMode,
            currentValue: currNum,
            targetValue: targetNum,
            unitLabel: priorityForm.unitLabel,
          });
          showToast("Priority updated");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Failed to update priority");
        }
      } else {
        showToast("Priority updated");
      }
    } else {
      const tempId = `pri-${Date.now()}`;
      const stepLines = priorityForm.initialSteps
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const tempMilestones =
        priorityForm.progressMode === "milestones"
          ? stepLines.map((t, i) => ({ id: `ms-${Date.now()}-${i}`, title: t, done: false }))
          : [];

      updateActiveOrg((org) => ({
        ...org,
        priorities: [
          {
            id: tempId,
            ownerId,
            theme: priorityForm.theme.trim() || "Company Priorities",
            title: cleanTitle,
            health: priorityForm.health,
            dueDate: priorityForm.dueDate.trim() || "Mar 31",
            note: priorityForm.note.trim(),
            progressMode: priorityForm.progressMode,
            currentValue: currNum,
            targetValue: targetNum,
            unitLabel: priorityForm.unitLabel.trim(),
            milestones: tempMilestones,
          },
          ...org.priorities,
        ],
      }));
      setExpandedPriorityIds((prev) => [tempId, ...prev]);
      setPriorityModalOpen(false);

      if (isLiveDb) {
        try {
          const res = await createPriorityAction({
            title: cleanTitle,
            ownerId,
            themeName: priorityForm.theme,
            dueDate: priorityForm.dueDate,
            statusNote: priorityForm.note,
            progressMode: priorityForm.progressMode,
            currentValue: currNum,
            targetValue: targetNum,
            unitLabel: priorityForm.unitLabel,
            milestones: stepLines,
          });
          updateActiveOrg((org) => ({
            ...org,
            priorities: org.priorities.map((p) =>
              p.id === tempId ? { ...p, id: res.id, milestones: res.milestones } : p
            ),
          }));
          setExpandedPriorityIds((prev) => prev.map((id) => (id === tempId ? res.id : id)));
          showToast("90-Day Priority created");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Failed to create priority");
        }
      } else {
        showToast("90-Day Priority created");
      }
    }
  };

  const handleDeletePriority = async (priId: string) => {
    updateActiveOrg((org) => ({
      ...org,
      priorities: org.priorities.filter((p) => p.id !== priId),
    }));
    setPriorityModalOpen(false);
    if (isLiveDb) {
      try {
        await deletePriorityAction(priId);
        showToast("Priority deleted");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to delete priority");
      }
    } else {
      showToast("Priority deleted");
    }
  };

  const updatePriorityMetricQuick = async (pri: WorkspacePriority, nextValue: number) => {
    const safeVal = Math.max(0, nextValue);
    const autoDone =
      pri.targetValue && safeVal >= pri.targetValue && pri.health !== "done"
        ? "green"
        : pri.health;

    updateActiveOrg((org) => ({
      ...org,
      priorities: org.priorities.map((p) =>
        p.id === pri.id ? { ...p, currentValue: safeVal, health: autoDone } : p
      ),
    }));

    if (isLiveDb) {
      try {
        await updatePriorityAction({
          priorityId: pri.id,
          currentValue: safeVal,
          health: autoDone,
        });
        showToast(`Updated to ${safeVal}${pri.unitLabel ? ` ${pri.unitLabel}` : ""}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to update progress");
      }
    } else {
      showToast(`Progress updated to ${safeVal}`);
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
        showToast("Step saved");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to add step");
      }
    } else {
      showToast("Step added");
    }
  };

  // Blockers & Actions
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
        showToast("Added to Weekly Sync blockers");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to create blocker");
      }
    } else {
      showToast("Flagged for Weekly Sync");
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
                dueDate: solveForm.dueDate || "Next Week",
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
          dueDate: solveForm.dueDate || "Next Week",
        });
        showToast("Blocker solved & 7-day Action saved");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save resolution");
      }
    } else {
      showToast("Blocker solved & 7-day Action created");
    }
  };

  const handleCreateActionItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newActionTitle.trim();
    if (!title) return;
    const ownerId = newActionOwnerId || signedInLeader.id;
    const dueDate = newActionDueDate.trim() || "Next Week";
    const tempId = `act-${Date.now()}`;

    updateActiveOrg((org) => ({
      ...org,
      actions: [{ id: tempId, ownerId, title, dueDate, done: false, fromBlocker: null }, ...org.actions],
    }));
    setNewActionTitle("");

    if (isLiveDb) {
      try {
        const res = await createActionItemAction({ title, ownerId, dueDate });
        updateActiveOrg((org) => ({
          ...org,
          actions: org.actions.map((a) => (a.id === tempId ? { ...a, id: res.id } : a)),
        }));
        showToast("7-Day Action saved");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to add action item");
      }
    } else {
      showToast("7-Day Action added");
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

  // Team Management
  const handleAddTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = newMemberForm.fullName.trim();
    const email = newMemberForm.email.trim().toLowerCase();
    const jobTitle = newMemberForm.jobTitle.trim() || "Leadership Team";
    if (!fullName || !email.includes("@")) {
      showToast("Enter a full name and valid email");
      return;
    }

    if (isLiveDb) {
      try {
        const res = await addTeamMemberAction({ fullName, email, jobTitle, role: "leader" });
        updateActiveOrg((org) => ({
          ...org,
          leaders: org.leaders.some((l) => l.id === res.leader.id)
            ? org.leaders
            : [...org.leaders, res.leader],
        }));
        setNewMemberForm({ fullName: "", email: "", jobTitle: "" });
        showToast(`${fullName} added to ${activeOrg.name}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not add team member");
      }
    } else {
      const initials = (fullName.split(/\s+/).map((p) => p[0] || "").join("").slice(0, 2) || "LT").toUpperCase();
      updateActiveOrg((org) => ({
        ...org,
        leaders: [
          ...org.leaders,
          {
            id: `u-${Date.now()}`,
            name: fullName,
            email,
            role: jobTitle,
            memberRole: "leader",
            initials,
            color: AVATAR_COLORS[org.leaders.length % AVATAR_COLORS.length],
          },
        ],
      }));
      setNewMemberForm({ fullName: "", email: "", jobTitle: "" });
      showToast(`${fullName} added`);
    }
  };

  const handleRemoveTeamMember = async (targetUserId: string) => {
    if (targetUserId === signedInLeader.id) {
      showToast("You cannot remove yourself");
      return;
    }
    updateActiveOrg((org) => ({
      ...org,
      leaders: org.leaders.filter((l) => l.id !== targetUserId),
    }));
    if (isLiveDb) {
      try {
        await removeTeamMemberAction(targetUserId);
        showToast("Team member removed");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not remove member");
      }
    } else {
      showToast("Team member removed");
    }
  };

  // Guided Monday Check-In
  const openCheckInDrawer = () => {
    const kpiDraft: Record<string, string> = {};
    myKpis.forEach((k) => {
      kpiDraft[k.id] = k.values[3] === "" ? "" : String(k.values[3]);
    });
    const metricDraft: Record<string, string> = {};
    myPriorities.forEach((p) => {
      if (p.progressMode === "metric") {
        metricDraft[p.id] = String(p.currentValue ?? 0);
      }
    });
    setCheckInKpiDraft(kpiDraft);
    setCheckInMetricDraft(metricDraft);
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
      const nextPriorities = org.priorities.map((p) => {
        if (p.progressMode === "metric" && p.id in checkInMetricDraft) {
          const parsed = Number(checkInMetricDraft[p.id]);
          if (!Number.isNaN(parsed)) return { ...p, currentValue: parsed };
        }
        return p;
      });
      const nextBlockers = checkInBlocker.trim()
        ? [
            {
              id: `blk-${Date.now()}`,
              ownerId: signedInLeader.id,
              title: checkInBlocker.trim(),
              priority: "high" as const,
              category: "Check-In",
              notes: `Submitted by ${signedInLeader.name} during weekly check-in.`,
              status: "open" as const,
            },
            ...org.blockers,
          ]
        : org.blockers;
      const nextCheckedIn = org.checkedInUserIds.includes(signedInLeader.id)
        ? org.checkedInUserIds
        : [...org.checkedInUserIds, signedInLeader.id];

      return {
        ...org,
        kpis: nextKpis,
        priorities: nextPriorities,
        blockers: nextBlockers,
        checkedInUserIds: nextCheckedIn,
      };
    });
    setCheckInOpen(false);

    if (isLiveDb) {
      try {
        for (const p of myPriorities) {
          const nextVal =
            p.progressMode === "metric" && p.id in checkInMetricDraft
              ? Number(checkInMetricDraft[p.id])
              : p.currentValue;
          await updatePriorityAction({
            priorityId: p.id,
            health: p.health,
            statusNote: p.note,
            ...(p.progressMode === "metric" && !Number.isNaN(nextVal) ? { currentValue: nextVal } : {}),
          });
        }
        await submitMondayCheckInAction({
          weekStartDate: currentWeekIso,
          kpiUpdates,
          blockerTitle: checkInBlocker.trim() || undefined,
          digestSummary: `${signedInLeader.name} updated ${kpiUpdates.length} KPIs and ${myPriorities.length} priorities.`,
        });
        showToast("Weekly check-in saved!");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Failed to save check-in");
      }
    } else {
      showToast(`Weekly check-in complete for ${signedInLeader.name.split(" ")[0]}!`);
    }
  };

  // Onboarding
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
        showToast(`Created "${cleanName}"! Loading workspace...`);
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
          email: l.email.trim() || `leader${idx + 1}@company.com`,
          role: l.role.trim() || "Leader",
          memberRole: idx === 0 ? "owner" : "leader",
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
          progressMode: "milestones",
          currentValue: 0,
          targetValue: null,
          unitLabel: "",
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
        ? offPri.map(
            (p) =>
              `   - [${p.health.toUpperCase()}] ${p.title} (${getLeader(p.ownerId).name}) — ${priorityProgressSummary(p)}${p.note ? ` · ${p.note}` : ""}`
          )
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

  const advanceSegment = () => {
    if (activeSegment === "all") return;
    const idx = MEETING_SEGMENTS.findIndex((s) => s.id === activeSegment);
    if (idx >= 0 && idx < MEETING_SEGMENTS.length - 1) {
      setActiveSegment(MEETING_SEGMENTS[idx + 1].id);
    } else {
      handleOpenRecap();
    }
  };

  // Reusable Team Filter Bar for Health, Scorecard, Priorities
  const renderTeamFilterBar = () => (
    <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200/90 rounded-2xl px-3.5 py-2.5 shadow-2xs">
      <span className="text-xs font-semibold text-slate-500 mr-1">Show data for:</span>
      <button
        type="button"
        onClick={() => setOwnerFilter("all")}
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
          ownerFilter === "all"
            ? "bg-slate-900 text-white"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
        }`}
      >
        <Users className="w-3.5 h-3.5" />
        <span>All Team ({activeOrg.leaders.length})</span>
      </button>
      {activeOrg.leaders.map((leader) => {
        const selected = ownerFilter === leader.id;
        return (
          <button
            key={leader.id}
            type="button"
            onClick={() => setOwnerFilter(selected ? "all" : leader.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
              selected
                ? "bg-indigo-600 text-white shadow-xs"
                : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100"
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center ${
                selected ? "bg-white/20 text-white" : leader.color
              }`}
            >
              {leader.initials}
            </span>
            <span>{leader.name.split(" ")[0]}</span>
          </button>
        );
      })}
    </div>
  );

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

            {/* Right Controls — Clear separation between Team, Check-In, and Signed-in Account */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTeamModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                <Users className="w-3.5 h-3.5 text-slate-500" />
                <span>Team ({activeOrg.leaders.length})</span>
              </button>

              <button
                type="button"
                onClick={openCheckInDrawer}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>My Weekly Check-In</span>
              </button>

              {signedInLeader && (
                <div className="hidden sm:flex items-center gap-2 pl-2 ml-1 border-l border-slate-200">
                  <span
                    className={`w-7 h-7 rounded-full text-[10px] font-bold flex items-center justify-center ${signedInLeader.color}`}
                    title={`Signed in as ${signedInLeader.name}`}
                  >
                    {signedInLeader.initials}
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-semibold text-slate-800">{signedInLeader.name}</p>
                    <p className="text-[10px] text-slate-400">Signed in</p>
                  </div>
                </div>
              )}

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
              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {activeOrg.priorities.length}
              </span>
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
                  Spot stalled priorities, missed targets, and missing updates in 10 seconds.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={openAddKpiModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="w-3.5 h-3.5" /> Add KPI
                </button>
                <button
                  type="button"
                  onClick={openAddPriorityModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" /> Add 90-Day Priority
                </button>
              </div>
            </div>

            {renderTeamFilterBar()}

            {/* Check-In Roster by Name */}
            <div className="bg-white rounded-2xl border border-slate-200/85 p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  This Week&apos;s Team Check-Ins ({activeOrg.checkedInUserIds.length}/{activeOrg.leaders.length})
                </span>
                <button
                  type="button"
                  onClick={() => setTeamModalOpen(true)}
                  className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Manage Team
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeOrg.leaders.map((leader) => {
                  const done = activeOrg.checkedInUserIds.includes(leader.id);
                  return (
                    <button
                      key={leader.id}
                      type="button"
                      onClick={() => setOwnerFilter(ownerFilter === leader.id ? "all" : leader.id)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs transition-colors ${
                        done
                          ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                          : "bg-amber-50/60 border-amber-200 text-amber-900"
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center ${leader.color}`}>
                        {leader.initials}
                      </span>
                      <span className="font-semibold">{leader.name}</span>
                      <span className="text-[11px] opacity-80">
                        {done ? "✓ Checked in" : "• Pending"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Missing This Week's Numbers Alert */}
            {missingThisWeekKpis.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>{missingThisWeekKpis.length} weekly KPI{missingThisWeekKpis.length > 1 ? "s are" : " is"} missing</strong> a number for{" "}
                    {weekSlots[3]?.label}:{" "}
                    {missingThisWeekKpis
                      .slice(0, 3)
                      .map((k) => `${k.name} (${getLeader(k.ownerId).name.split(" ")[0]})`)
                      .join(", ")}
                    {missingThisWeekKpis.length > 3 ? ` +${missingThisWeekKpis.length - 3} more` : ""}.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("scorecard")}
                  className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-semibold hover:bg-amber-800 shrink-0"
                >
                  Enter Numbers →
                </button>
              </div>
            )}

            {/* 3-Column Red / Yellow / Green Health Board */}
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
                            <div key={`${item.kind}-${item.id}`} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                                    item.kind === "kpi" ? "bg-rose-100 text-rose-800" : "bg-indigo-100 text-indigo-800"
                                  }`}
                                >
                                  {item.kind === "kpi" ? "Weekly KPI Miss" : "90-Day Priority"}
                                </span>
                                {item.kind === "priority" && item.priorityRef && (
                                  <button
                                    type="button"
                                    onClick={() => openEditPriorityModal(item.priorityRef!)}
                                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                                  >
                                    <Pencil className="w-3 h-3" /> Update
                                  </button>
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
                                    Add to Sync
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
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Weekly KPI Scorecard</h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Click any cell to enter or update a weekly number. Green = hit target, Red = missed.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddKpiModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Weekly KPI</span>
              </button>
            </div>

            {renderTeamFilterBar()}

            <div className="bg-white rounded-2xl border border-slate-200/85 shadow-xs overflow-hidden">
              {visibleKpis.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <BarChart3 className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">No weekly KPIs found for this filter.</p>
                  <button
                    type="button"
                    onClick={openAddKpiModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                  >
                    <Plus className="w-4 h-4" /> Add Your First KPI
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                        <th className="py-3 pl-5 pr-3">Owner</th>
                        <th className="py-3 px-3">Weekly Metric</th>
                        <th className="py-3 px-3 text-right">Target</th>
                        {weekSlots.map((w, i) => (
                          <th key={w.iso} className={`py-3 px-3 text-right ${i === 3 ? "bg-indigo-50/70 text-indigo-800" : ""}`}>
                            {i === 3 ? `${w.label} (This Week)` : w.label}
                          </th>
                        ))}
                        <th className="py-3 pl-3 pr-5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {visibleKpis.map((k) => {
                        const owner = getLeader(k.ownerId);
                        const latestHit = isKpiHit(k.values[3], k.target, k.rule);
                        return (
                          <tr key={k.id} className="hover:bg-slate-50/60 group">
                            <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-2">
                                <span className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center ${owner.color}`}>
                                  {owner.initials}
                                </span>
                                <span className="font-medium text-slate-800">{owner.name.split(" ")[0]}</span>
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-slate-900">{k.name}</span>
                                <button
                                  type="button"
                                  onClick={() => openEditKpiModal(k)}
                                  title="Edit KPI settings"
                                  className="p-1 rounded-md text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right text-slate-600 font-medium whitespace-nowrap">
                              {k.rule === "lte" ? "≤ " : "≥ "}
                              {formatMetric(k.target, k.unit)}
                            </td>
                            {k.values.map((v, wIdx) => {
                              const hit = isKpiHit(v, k.target, k.rule);
                              const isEd = editingCell && editingCell.kpiId === k.id && editingCell.weekIdx === wIdx;
                              const isBlank = v === "";
                              const cls =
                                hit === true
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:ring-2 hover:ring-emerald-300"
                                  : hit === false
                                  ? "bg-rose-50 text-rose-800 border-rose-200 hover:ring-2 hover:ring-rose-300"
                                  : "bg-white text-slate-400 border-dashed border-slate-300 hover:border-indigo-400 hover:text-indigo-600";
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
                                      title="Click to enter or edit number"
                                      className={`min-w-[82px] px-2.5 py-1.5 rounded-lg border text-sm font-semibold transition-all ${cls}`}
                                    >
                                      {isBlank ? "+ Enter" : formatMetric(v, k.unit)}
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
                                <span className="text-xs text-amber-600 font-medium">Needs Entry</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: 90-DAY PRIORITIES (NUMERIC GOALS + CHECKLIST STEPS) */}
        {activeTab === "priorities" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">90-Day Priorities</h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Track each quarterly goal by <strong>numeric target</strong> (e.g., 34 / 90 leads) or by <strong>checklist steps</strong>. Click <strong>Update</strong> on any card to log progress.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddPriorityModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add 90-Day Priority</span>
              </button>
            </div>

            {renderTeamFilterBar()}

            {visiblePriorities.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/85 p-10 text-center space-y-3">
                <Target className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">No 90-day priorities for this filter yet.</p>
                <button
                  type="button"
                  onClick={openAddPriorityModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  <Plus className="w-4 h-4" /> Add 90-Day Priority
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visiblePriorities.map((pri) => {
                  const owner = getLeader(pri.ownerId);
                  const pct = priorityProgressPct(pri);
                  const isOpen = expandedPriorityIds.includes(pri.id);
                  const isEditingMetric = editingMetricPriId === pri.id;
                  return (
                    <div key={pri.id} className="bg-white rounded-2xl border border-slate-200/85 p-4 sm:p-5 shadow-xs space-y-3.5">
                      {/* Top row: Owner + Theme + Update Button */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center ${owner.color}`}>
                            {owner.initials}
                          </span>
                          <span className="text-xs font-semibold text-slate-800">{owner.name}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">{pri.theme}</span>
                          <span className="text-[11px] text-slate-400">Due {pri.dueDate}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => openEditPriorityModal(pri)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/70 hover:bg-indigo-100 shrink-0"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Update</span>
                        </button>
                      </div>

                      {/* Title + Traffic Light Selector */}
                      <div className="space-y-2">
                        <h3 className="text-base font-bold text-slate-900 leading-snug">{pri.title}</h3>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(["green", "yellow", "red", "done"] as const).map((h) => (
                            <button
                              key={h}
                              type="button"
                              onClick={() => setPriorityHealth(pri.id, h)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                pri.health === h
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                              }`}
                            >
                              {HEALTH_META[h].label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Status Note */}
                      {pri.note ? (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-xl p-2.5 leading-relaxed">
                          {pri.note}
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditPriorityModal(pri)}
                          className="text-xs text-slate-400 hover:text-indigo-600 italic"
                        >
                          + Add a weekly status note...
                        </button>
                      )}

                      {/* Progress Area: Numeric Goal OR Checklist Steps */}
                      <div className="pt-2 border-t border-slate-100 space-y-2.5">
                        {pri.progressMode === "metric" && pri.targetValue ? (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Hash className="w-4 h-4 text-indigo-600" />
                                {isEditingMetric ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="number"
                                      step="any"
                                      autoFocus
                                      value={editingMetricVal}
                                      onChange={(e) => setEditingMetricVal(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          const num = Number(editingMetricVal);
                                          if (!Number.isNaN(num)) updatePriorityMetricQuick(pri, num);
                                          setEditingMetricPriId(null);
                                        }
                                        if (e.key === "Escape") setEditingMetricPriId(null);
                                      }}
                                      onBlur={() => {
                                        const num = Number(editingMetricVal);
                                        if (!Number.isNaN(num) && editingMetricVal.trim() !== "") {
                                          updatePriorityMetricQuick(pri, num);
                                        }
                                        setEditingMetricPriId(null);
                                      }}
                                      className="w-20 px-2 py-1 text-sm font-bold bg-white border-2 border-indigo-500 rounded-lg focus:outline-none"
                                    />
                                    <span className="text-xs text-slate-500">
                                      / {pri.targetValue.toLocaleString("en-US")} {pri.unitLabel}
                                    </span>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMetricPriId(pri.id);
                                      setEditingMetricVal(String(pri.currentValue));
                                    }}
                                    title="Click to type exact progress"
                                    className="text-sm font-bold text-slate-900 hover:text-indigo-700 underline decoration-dashed underline-offset-4"
                                  >
                                    {pri.currentValue.toLocaleString("en-US")} / {pri.targetValue.toLocaleString("en-US")}{" "}
                                    {pri.unitLabel}
                                  </button>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => updatePriorityMetricQuick(pri, pri.currentValue - 1)}
                                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                                >
                                  -1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updatePriorityMetricQuick(pri, pri.currentValue + 1)}
                                  className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-xs font-bold text-indigo-700 border border-indigo-200"
                                >
                                  +1
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updatePriorityMetricQuick(pri, pri.currentValue + 5)}
                                  className="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-xs font-bold text-indigo-700 border border-indigo-200"
                                >
                                  +5
                                </button>
                                <span className="text-xs font-bold text-slate-700 ml-1">{pct}%</span>
                              </div>
                            </div>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  pct >= 100 ? "bg-emerald-500" : "bg-indigo-600"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </>
                        ) : (
                          <>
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
                                Checklist Steps ({pri.milestones.filter((m) => m.done).length}/{pri.milestones.length})
                              </span>
                              <span>{pct}%</span>
                            </button>
                            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                            </div>

                            {isOpen && (
                              <div className="pt-1.5 space-y-1.5">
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
                                    placeholder="Add a step..."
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
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: GUIDED WEEKLY SYNC RUNNER */}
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

              {/* Working Agenda Stepper + All-Panels Toggle */}
              <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {MEETING_SEGMENTS.map((seg, i) => (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => setActiveSegment(seg.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        activeSegment === seg.id
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      {i + 1}. {seg.label} ({seg.mins}m)
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setActiveSegment("all")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      activeSegment === "all"
                        ? "bg-white text-slate-900"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" /> All
                  </button>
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
                          title={`${l.name} (${here ? "Present" : "Absent"})`}
                        >
                          {l.initials}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Step 1: Check-In & Attendance */}
            {(activeSegment === "checkin" || activeSegment === "all") && (
              <div className="bg-white rounded-2xl border border-slate-200/85 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">1. Team Check-In & Wins (5 min)</h3>
                    <p className="text-xs text-slate-500">Quickly share one business win and confirm everyone&apos;s numbers are in.</p>
                  </div>
                  {activeSegment !== "all" && (
                    <button
                      type="button"
                      onClick={advanceSegment}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      Next: Weekly KPIs <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activeOrg.leaders.map((l) => {
                    const checked = activeOrg.checkedInUserIds.includes(l.id);
                    const present = presentIds.includes(l.id);
                    return (
                      <div key={l.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center ${l.color}`}>
                            {l.initials}
                          </span>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{l.name}</p>
                            <p className="text-[11px] text-slate-500">{l.role}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span
                            className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              checked ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {checked ? "Checked in" : "Pending"}
                          </span>
                          <p className="text-[10px] text-slate-400 mt-0.5">{present ? "In room" : "Absent"}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 2: Weekly KPIs */}
            {(activeSegment === "kpis" || activeSegment === "all") && (
              <div className="bg-white rounded-2xl border border-slate-200/85 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      2. Weekly KPIs ({kpiStats.hit}/{kpiStats.total} On Target · {kpiStats.miss} Off Target)
                    </h3>
                    <p className="text-xs text-slate-500">Flag any missed number as a blocker to solve in Step 5.</p>
                  </div>
                  {activeSegment !== "all" && (
                    <button
                      type="button"
                      onClick={advanceSegment}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      Next: 90-Day Priorities <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {activeOrg.kpis.map((k) => {
                    const hit = isKpiHit(k.values[3], k.target, k.rule);
                    return (
                      <div
                        key={k.id}
                        className={`flex items-center justify-between p-3 rounded-xl border text-xs ${
                          hit === false
                            ? "bg-rose-50/70 border-rose-200"
                            : hit === true
                            ? "bg-emerald-50/50 border-emerald-200"
                            : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <div>
                          <p className="font-bold text-slate-900">{k.name}</p>
                          <p className="text-slate-500">
                            {getLeader(k.ownerId).name} · Target {k.rule === "lte" ? "≤" : "≥"} {formatMetric(k.target, k.unit)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-bold px-2.5 py-1 rounded-lg ${
                              hit === false
                                ? "bg-rose-100 text-rose-800"
                                : hit === true
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {formatMetric(k.values[3], k.unit)}
                          </span>
                          {hit === false && (
                            <button
                              type="button"
                              onClick={() =>
                                flagToBlockers(
                                  `${k.name} missed target (${formatMetric(k.values[3], k.unit)} vs ${formatMetric(k.target, k.unit)})`,
                                  k.ownerId,
                                  "KPI Miss",
                                  "Flagged during Weekly Sync"
                                )
                              }
                              className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-100"
                              title="Add to Blockers"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 3: 90-Day Priorities Review */}
            {(activeSegment === "priorities" || activeSegment === "all") && (
              <div className="bg-white rounded-2xl border border-slate-200/85 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      3. 90-Day Priorities ({activeOrg.priorities.length})
                    </h3>
                    <p className="text-xs text-slate-500">Review progress on quarterly goals. Flag anything Yellow or Red to Solve Blockers.</p>
                  </div>
                  {activeSegment !== "all" && (
                    <button
                      type="button"
                      onClick={advanceSegment}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      Next: 7-Day Actions <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeOrg.priorities.map((p) => {
                    const owner = getLeader(p.ownerId);
                    const pct = priorityProgressPct(p);
                    return (
                      <div key={p.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${HEALTH_META[p.health].badge}`}>
                            {HEALTH_META[p.health].label}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditPriorityModal(p)}
                              className="text-[11px] font-semibold text-indigo-600 hover:underline"
                            >
                              Update
                            </button>
                            {(p.health === "red" || p.health === "yellow") && (
                              <button
                                type="button"
                                onClick={() => flagToBlockers(p.title, p.ownerId, "Priority", p.note)}
                                className="text-[11px] font-semibold text-rose-700 hover:underline inline-flex items-center gap-0.5"
                              >
                                <Flag className="w-3 h-3" /> Discuss
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{p.title}</p>
                        <div className="flex items-center justify-between text-xs text-slate-600">
                          <span>{owner.name}</span>
                          <span className="font-semibold">{priorityProgressSummary(p)}</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 4: 7-Day Action Items */}
            {(activeSegment === "actions" || activeSegment === "all") && (
              <div className="bg-white rounded-2xl border border-slate-200/85 p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <ListChecks className="w-4 h-4 text-indigo-600" /> 4. 7-Day Action Items
                    </h3>
                    <p className="text-xs text-slate-500">Check off last week&apos;s commitments or add new 7-day actions.</p>
                  </div>
                  {activeSegment !== "all" && (
                    <button
                      type="button"
                      onClick={advanceSegment}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      Next: Solve Blockers <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Inline Add Action Form */}
                <form onSubmit={handleCreateActionItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newActionTitle}
                    onChange={(e) => setNewActionTitle(e.target.value)}
                    placeholder="Add a 7-day action item..."
                    className="sm:col-span-6 text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none"
                  />
                  <select
                    value={newActionOwnerId}
                    onChange={(e) => setNewActionOwnerId(e.target.value)}
                    className="sm:col-span-3 text-xs px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {activeOrg.leaders.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newActionDueDate}
                    onChange={(e) => setNewActionDueDate(e.target.value)}
                    placeholder="Due date"
                    className="sm:col-span-2 text-xs px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    + Add
                  </button>
                </form>

                <div className="divide-y divide-slate-100">
                  {activeOrg.actions.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">No 7-day actions yet.</p>
                  ) : (
                    activeOrg.actions.map((act) => (
                      <label key={act.id} className="py-2.5 flex items-center gap-2.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={act.done}
                          onChange={() => handleToggleActionItem(act.id)}
                          className="rounded border-slate-300 text-emerald-600"
                        />
                        <span className={`flex-1 ${act.done ? "line-through text-slate-400" : "text-slate-800 font-medium"}`}>
                          {act.title}
                        </span>
                        <span className="text-slate-500 shrink-0">
                          {getLeader(act.ownerId).name.split(" ")[0]} · {act.dueDate}
                        </span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Step 5: Solve Blockers */}
            {(activeSegment === "blockers" || activeSegment === "all") && (
              <div className="bg-white rounded-2xl border border-slate-200/85 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <MessageSquareWarning className="w-4 h-4 text-amber-600" /> 5. Solve Blockers & Decisions ({openBlockers.length})
                    </h3>
                    <p className="text-xs text-slate-500">Discuss each blocker, record the decision, and turn it into a 7-day action with one owner.</p>
                  </div>
                  {activeSegment !== "all" && (
                    <button
                      type="button"
                      onClick={handleOpenRecap}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <Copy className="w-3.5 h-3.5" /> Finish & Copy Recap
                    </button>
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newBlockerInput.trim()) return;
                    flagToBlockers(newBlockerInput.trim(), signedInLeader.id, "Sync", "");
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
                  <button type="submit" className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
                    + Add Blocker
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
                                dueDate: "Next Week",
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
            )}
          </div>
        )}
      </main>

      {/* ADD / EDIT KPI MODAL */}
      {kpiModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingKpi ? "Edit Weekly KPI" : "Add Weekly KPI"}
              </h3>
              <button type="button" onClick={() => setKpiModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveKpi} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Metric Name</label>
                <input
                  type="text"
                  required
                  value={kpiForm.name}
                  onChange={(e) => setKpiForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g., Qualified Leads Generated, Weekly Revenue"
                  className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Owner</label>
                <select
                  value={kpiForm.ownerId}
                  onChange={(e) => setKpiForm((f) => ({ ...f, ownerId: e.target.value }))}
                  className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {activeOrg.leaders.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Format</label>
                  <select
                    value={kpiForm.unit}
                    onChange={(e) =>
                      setKpiForm((f) => ({ ...f, unit: e.target.value as "currency" | "percent" | "number" }))
                    }
                    className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="number">Number (#)</option>
                    <option value="currency">Dollars ($)</option>
                    <option value="percent">Percent (%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Weekly Target</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={kpiForm.target}
                    onChange={(e) => setKpiForm((f) => ({ ...f, target: e.target.value }))}
                    placeholder="e.g., 15"
                    className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target is met when number is:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setKpiForm((f) => ({ ...f, rule: "gte" }))}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border ${
                      kpiForm.rule === "gte"
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    At or above (≥)
                  </button>
                  <button
                    type="button"
                    onClick={() => setKpiForm((f) => ({ ...f, rule: "lte" }))}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border ${
                      kpiForm.rule === "lte"
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    At or below (≤)
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                {editingKpi ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteKpi(editingKpi.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove KPI
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setKpiModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700">
                    {editingKpi ? "Save Changes" : "Add KPI"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / UPDATE 90-DAY PRIORITY MODAL */}
      {priorityModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingPriority ? "Update 90-Day Priority" : "Add 90-Day Priority"}
              </h3>
              <button type="button" onClick={() => setPriorityModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePriority} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority Goal</label>
                <input
                  type="text"
                  required
                  value={priorityForm.title}
                  onChange={(e) => setPriorityForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Generate 90 qualified leads this quarter"
                  className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner</label>
                  <select
                    value={priorityForm.ownerId}
                    onChange={(e) => setPriorityForm((f) => ({ ...f, ownerId: e.target.value }))}
                    className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {activeOrg.leaders.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
                  <input
                    type="text"
                    value={priorityForm.dueDate}
                    onChange={(e) => setPriorityForm((f) => ({ ...f, dueDate: e.target.value }))}
                    placeholder="Mar 31"
                    className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Dual-Mode Progress Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">How do you want to track progress?</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPriorityForm((f) => ({ ...f, progressMode: "metric" }))}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      priorityForm.progressMode === "metric"
                        ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900">Numeric Target</p>
                    <p className="text-[11px] text-slate-500">e.g., 34 of 90 qualified leads</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriorityForm((f) => ({ ...f, progressMode: "milestones" }))}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      priorityForm.progressMode === "milestones"
                        ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-bold text-slate-900">Checklist Steps</p>
                    <p className="text-[11px] text-slate-500">e.g., 3 project milestones</p>
                  </button>
                </div>
              </div>

              {priorityForm.progressMode === "metric" ? (
                <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl bg-indigo-50/50 border border-indigo-100">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current</label>
                    <input
                      type="number"
                      step="any"
                      value={priorityForm.currentValue}
                      onChange={(e) => setPriorityForm((f) => ({ ...f, currentValue: e.target.value }))}
                      className="w-full text-sm font-bold px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Target</label>
                    <input
                      type="number"
                      step="any"
                      value={priorityForm.targetValue}
                      onChange={(e) => setPriorityForm((f) => ({ ...f, targetValue: e.target.value }))}
                      className="w-full text-sm font-bold px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Unit</label>
                    <input
                      type="text"
                      value={priorityForm.unitLabel}
                      onChange={(e) => setPriorityForm((f) => ({ ...f, unitLabel: e.target.value }))}
                      placeholder="leads"
                      className="w-full text-sm px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              ) : (
                !editingPriority && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Starter Checklist Steps (one per line, optional)
                    </label>
                    <textarea
                      rows={3}
                      value={priorityForm.initialSteps}
                      onChange={(e) => setPriorityForm((f) => ({ ...f, initialSteps: e.target.value }))}
                      placeholder={"Draft SOP\nTrain team leads\nAudit first 5 projects"}
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    />
                  </div>
                )
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["green", "yellow", "red", "done"] as const).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setPriorityForm((f) => ({ ...f, health: h }))}
                      className={`py-1.5 rounded-lg text-xs font-semibold border ${
                        priorityForm.health === h
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-600 border-slate-200"
                      }`}
                    >
                      {HEALTH_META[h].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Latest Update Note</label>
                <textarea
                  rows={2}
                  value={priorityForm.note}
                  onChange={(e) => setPriorityForm((f) => ({ ...f, note: e.target.value }))}
                  placeholder="Brief 1-2 sentence status update for the team..."
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {editingPriority ? (
                  <button
                    type="button"
                    onClick={() => handleDeletePriority(editingPriority.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Priority
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setPriorityModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Cancel
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700">
                    {editingPriority ? "Save Update" : "Create Priority"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEAM MANAGEMENT MODAL */}
      {teamModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Leadership Team — {activeOrg.name}</h3>
                <p className="text-xs text-slate-500">Add or remove leaders who own KPIs and 90-day priorities.</p>
              </div>
              <button type="button" onClick={() => setTeamModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {activeOrg.leaders.map((l) => (
                <div key={l.id} className="p-3 flex items-center justify-between gap-2 bg-white">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center ${l.color}`}>
                      {l.initials}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {l.name} {l.id === signedInLeader?.id ? <span className="text-indigo-600">(You)</span> : null}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {l.role} {l.email ? `· ${l.email}` : ""}
                      </p>
                    </div>
                  </div>
                  {l.id !== signedInLeader?.id && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTeamMember(l.id)}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-800 px-2 py-1 rounded-lg hover:bg-rose-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <form onSubmit={handleAddTeamMember} className="space-y-3 pt-2 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-800">Add a New Team Member</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={newMemberForm.fullName}
                  onChange={(e) => setNewMemberForm((f) => ({ ...f, fullName: e.target.value }))}
                  placeholder="Full Name"
                  className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
                <input
                  type="email"
                  required
                  value={newMemberForm.email}
                  onChange={(e) => setNewMemberForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="Work Email"
                  className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMemberForm.jobTitle}
                  onChange={(e) => setNewMemberForm((f) => ({ ...f, jobTitle: e.target.value }))}
                  placeholder="Role / Department (e.g., Sales Lead)"
                  className="flex-1 text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GUIDED MONDAY CHECK-IN DRAWER */}
      {checkInOpen && signedInLeader && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-600">
                  Step {checkInStep} of 3 · Guided Weekly Check-In
                </p>
                <h3 className="text-base font-bold text-slate-900">{signedInLeader.name}</h3>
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
                    <p className="text-xs text-slate-400 italic">No KPIs assigned to {signedInLeader.name} yet.</p>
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
                    Update your progress numbers or steps, pick your status, and leave a brief note.
                  </p>
                  {myPriorities.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No 90-day priorities assigned to {signedInLeader.name} yet.</p>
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
                        {p.progressMode === "metric" && p.targetValue ? (
                          <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200">
                            <span className="text-xs font-semibold text-slate-600">Progress:</span>
                            <input
                              type="number"
                              step="any"
                              value={checkInMetricDraft[p.id] ?? String(p.currentValue)}
                              onChange={(e) => setCheckInMetricDraft((d) => ({ ...d, [p.id]: e.target.value }))}
                              className="w-24 px-2 py-1 text-sm font-bold border border-slate-300 rounded-md"
                            />
                            <span className="text-xs text-slate-500">
                              / {p.targetValue} {p.unitLabel}
                            </span>
                          </div>
                        ) : (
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
                        )}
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
