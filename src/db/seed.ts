import { loadLocalEnv } from "./load-env";
loadLocalEnv();

import { db } from "./index";
import { organizations, users, memberships, kpis, priorities, priorityMilestones, blockers, actionItems } from "./schema";
import { INDUSTRY_TEMPLATES } from "../lib/domain.mjs";

async function seed() {
  console.log("Seeding multi-tenant demo organizations...");

  const [owner] = await db
    .insert(users)
    .values({
      email: "raulvaughn@gmail.com",
      fullName: "Raul Vaughn",
      avatarColor: "bg-slate-900 text-white",
    })
    .onConflictDoNothing()
    .returning();

  const [ops] = await db
    .insert(users)
    .values({
      email: "ops@example.com",
      fullName: "Jordan Patel",
      avatarColor: "bg-indigo-600 text-white",
    })
    .onConflictDoNothing()
    .returning();

  if (!owner || !ops) {
    console.log("Demo users already exist — skipping duplicate seed.");
    return;
  }

  const [org] = await db
    .insert(organizations)
    .values({
      name: "Northstar Digital Agency",
      slug: "northstar-digital",
      industryTemplate: "agency",
      syncDay: "Tuesday",
      syncTime: "09:00",
    })
    .returning();

  await db.insert(memberships).values([
    { userId: owner.id, organizationId: org.id, role: "owner", jobTitle: "Founder & Managing Partner", joinedAt: new Date() },
    { userId: ops.id, organizationId: org.id, role: "leader", jobTitle: "Director of Operations", joinedAt: new Date() },
  ]);

  const template = INDUSTRY_TEMPLATES.agency;
  for (let i = 0; i < template.kpis.length; i++) {
    const k = template.kpis[i];
    await db.insert(kpis).values({
      organizationId: org.id,
      ownerId: i % 2 === 0 ? owner.id : ops.id,
      name: k.name,
      unitType: k.unitType,
      targetValue: String(k.targetValue),
      rule: k.rule,
      sortOrder: i,
    });
  }

  const [pri] = await db
    .insert(priorities)
    .values({
      organizationId: org.id,
      ownerId: ops.id,
      themeName: "Operational Excellence",
      title: "Standardize client onboarding checklist across all account pods",
      quarterLabel: "Q1 2027",
      health: "green",
      statusNote: "Template approved by all 3 pod leads; rolling out Monday.",
      dueDate: "Mar 15",
    })
    .returning();

  await db.insert(priorityMilestones).values([
    { organizationId: org.id, priorityId: pri.id, title: "Draft 10-step onboarding SOP", dueDate: "Jan 15", isDone: true, sortOrder: 0 },
    { organizationId: org.id, priorityId: pri.id, title: "Train account managers on kickoff deck", dueDate: "Feb 1", isDone: false, sortOrder: 1 },
  ]);

  await db.insert(blockers).values({
    organizationId: org.id,
    raisedById: ops.id,
    title: "Q1 contractor capacity is tight for two new SEO retainers",
    category: "Operations",
    priority: "high",
    notes: "Need decision on hiring a part-time analyst vs. shifting internal hours.",
    status: "open",
  });

  await db.insert(actionItems).values({
    organizationId: org.id,
    ownerId: owner.id,
    title: "Review two fractional analyst candidate resumes before Thursday",
    dueDate: "Jan 5",
    isDone: false,
  });

  console.log("Seed complete!");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
