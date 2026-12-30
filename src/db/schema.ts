import {
  pgTable,
  uuid,
  text,
  numeric,
  integer,
  boolean,
  timestamp,
  date,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const organizations = pgTable("organizations", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  industryTemplate: text("industry_template").notNull().default("blank"),
  syncDay: text("sync_day").notNull().default("Tuesday"),
  syncTime: text("sync_time").notNull().default("09:00"),
  timezone: text("timezone").notNull().default("America/Los_Angeles"),
  stripeCustomerId: text("stripe_customer_id"),
  planStatus: text("plan_status").notNull().default("trialing"), // trialing | active | past_due | canceled
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  avatarColor: text("avatar_color").notNull().default("bg-slate-800 text-white"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("leader"), // owner | leader | advisor
    jobTitle: text("job_title").notNull().default("Leadership Team"),
    invitedAt: timestamp("invited_at", { withTimezone: true }).defaultNow().notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("memberships_user_org_uidx").on(t.userId, t.organizationId),
    index("memberships_org_idx").on(t.organizationId),
  ]
);

export const magicLinks = pgTable(
  "magic_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    organizationId: uuid("organization_id").references(() => organizations.id, {
      onDelete: "cascade",
    }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("magic_links_email_idx").on(t.email)]
);

export const kpis = pgTable(
  "kpis",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    unitType: text("unit_type").notNull().default("number"), // number | currency | percent
    targetValue: numeric("target_value", { precision: 14, scale: 2 }).notNull(),
    rule: text("rule").notNull().default("gte"), // gte | lte
    sortOrder: integer("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("kpis_org_idx").on(t.organizationId)]
);

export const kpiEntries = pgTable(
  "kpi_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    kpiId: uuid("kpi_id")
      .notNull()
      .references(() => kpis.id, { onDelete: "cascade" }),
    weekStartDate: date("week_start_date").notNull(), // YYYY-MM-DD (Monday)
    value: numeric("value", { precision: 14, scale: 2 }).notNull(),
    updatedById: uuid("updated_by_id").references(() => users.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("kpi_entries_kpi_week_uidx").on(t.kpiId, t.weekStartDate),
    index("kpi_entries_org_week_idx").on(t.organizationId, t.weekStartDate),
  ]
);

export const priorities = pgTable(
  "priorities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    themeName: text("theme_name").notNull().default("Company Priorities"),
    title: text("title").notNull(),
    quarterLabel: text("quarter_label").notNull().default("Q1 2027"),
    health: text("health").notNull().default("green"), // green | yellow | red | done
    statusNote: text("status_note").notNull().default(""),
    dueDate: text("due_date").notNull().default("Mar 31"),
    progressMode: text("progress_mode").notNull().default("milestones"), // milestones | metric
    currentValue: numeric("current_value", { precision: 14, scale: 2 }).notNull().default("0"),
    targetValue: numeric("target_value", { precision: 14, scale: 2 }),
    unitLabel: text("unit_label").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("priorities_org_idx").on(t.organizationId)]
);

export const priorityMilestones = pgTable(
  "priority_milestones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    priorityId: uuid("priority_id")
      .notNull()
      .references(() => priorities.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    dueDate: text("due_date").notNull().default(""),
    isDone: boolean("is_done").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("priority_milestones_priority_idx").on(t.priorityId)]
);

export const checkIns = pgTable(
  "check_ins",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    weekStartDate: date("week_start_date").notNull(),
    digestSummary: text("digest_summary").notNull().default(""),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("check_ins_org_user_week_uidx").on(
      t.organizationId,
      t.userId,
      t.weekStartDate
    ),
  ]
);

export const blockers = pgTable(
  "blockers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    raisedById: uuid("raised_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("Team"),
    priority: text("priority").notNull().default("normal"), // high | normal
    notes: text("notes").notNull().default(""),
    status: text("status").notNull().default("open"), // open | solved
    decisionSummary: text("decision_summary"),
    solvedAt: timestamp("solved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("blockers_org_status_idx").on(t.organizationId, t.status)]
);

export const actionItems = pgTable(
  "action_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    sourceBlockerId: uuid("source_blocker_id").references(() => blockers.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    dueDate: text("due_date").notNull(),
    isDone: boolean("is_done").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("action_items_org_idx").on(t.organizationId)]
);

export const syncSessions = pgTable(
  "sync_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    meetingDate: date("meeting_date").notNull(),
    attendeeIds: jsonb("attendee_ids").$type<string[]>().notNull().default([]),
    durationMinutes: integer("duration_minutes").notNull().default(60),
    recapMarkdown: text("recap_markdown").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("sync_sessions_org_idx").on(t.organizationId)]
);
