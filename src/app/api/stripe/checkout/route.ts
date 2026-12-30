import { NextResponse } from "next/server";
import Stripe from "stripe";
import { requireOrgSession } from "@/lib/auth";

export async function POST() {
  try {
    const session = await requireOrgSession();
    if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_PRICE_ID_MONTHLY) {
      return NextResponse.json(
        { error: "Stripe is not configured in environment variables yet." },
        { status: 400 }
      );
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const checkout = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: process.env.STRIPE_PRICE_ID_MONTHLY, quantity: 1 }],
      client_reference_id: session.orgId,
      customer_email: session.email,
      success_url: `${appUrl}/?billing=success`,
      cancel_url: `${appUrl}/?billing=canceled`,
      metadata: { organizationId: session.orgId },
    });

    return NextResponse.json({ url: checkout.url });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to start checkout" },
      { status: 400 }
    );
  }
}
