import { NextResponse } from "next/server";
import { requireDbUser } from "@/lib/auth";
import { getStripeClient, StripeConfigError } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!user.stripeCustomerId) {
      return NextResponse.json(
        { error: "No Stripe billing account found. Upgrade a plan first." },
        { status: 400 }
      );
    }

    const stripe = getStripeClient();
    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin
    ).replace(/\/+$/, "");

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${appUrl}/accounts`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    if (error instanceof StripeConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[POST /api/billing/portal] Error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to open Stripe billing portal.",
      },
      { status: 500 }
    );
  }
}
