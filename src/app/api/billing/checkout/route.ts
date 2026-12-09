import { NextResponse } from "next/server";
import { z } from "zod";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  buildCheckoutLineItem,
  getStripeClient,
  StripeConfigError,
} from "@/lib/stripe";

const checkoutSchema = z.object({
  plan: z.enum(["plus", "pro_plus"]),
  interval: z.enum(["monthly", "annual"]).default("monthly"),
});

export async function POST(req: Request) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = checkoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid plan selection." },
        { status: 400 }
      );
    }

    const { plan, interval } = parsed.data;
    const stripe = getStripeClient();

    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name ?? undefined,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin
    ).replace(/\/+$/, "");

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [buildCheckoutLineItem(plan, interval)],
      allow_promotion_codes: true,
      success_url: `${appUrl}/accounts?billing=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/accounts?billing=canceled`,
      metadata: {
        userId: user.id,
        plan,
        interval,
      },
      subscription_data: {
        metadata: {
          userId: user.id,
          plan,
          interval,
        },
      },
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe did not return a checkout URL." },
        { status: 502 }
      );
    }

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    if (error instanceof StripeConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[POST /api/billing/checkout] Error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to start Stripe checkout.",
      },
      { status: 500 }
    );
  }
}
