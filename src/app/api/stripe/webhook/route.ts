import { NextResponse } from "next/server";
import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { organizations } from "@/db/schema";

export async function POST(request: Request) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Stripe webhook not configured" }, { status: 400 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "DATABASE_URL not configured" }, { status: 503 });
  }

  const db = getDb();
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const sig = request.headers.get("stripe-signature");
  const rawBody = await request.text();

  if (!sig) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const cs = event.data.object as Stripe.Checkout.Session;
    const orgId = cs.metadata?.organizationId || cs.client_reference_id;
    if (orgId) {
      await db
        .update(organizations)
        .set({
          planStatus: "active",
          stripeCustomerId: typeof cs.customer === "string" ? cs.customer : null,
        })
        .where(eq(organizations.id, orgId));
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const sub = event.data.object as Stripe.Subscription;
    if (typeof sub.customer === "string") {
      await db
        .update(organizations)
        .set({ planStatus: "canceled" })
        .where(eq(organizations.stripeCustomerId, sub.customer));
    }
  }

  return NextResponse.json({ received: true });
}
