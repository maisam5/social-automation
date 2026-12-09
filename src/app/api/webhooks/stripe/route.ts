import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { Plan } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAiCreditsLimitForPlan } from "@/lib/limits";
import {
  getStripeClient,
  resolvePlanFromMetadataOrPrice,
  StripeConfigError,
} from "@/lib/stripe";

async function updateUserSubscription(params: {
  userId?: string | null;
  customerId?: string | null;
  subscriptionId?: string | null;
  plan: Plan;
}) {
  const aiCreditsLimit = getAiCreditsLimitForPlan(params.plan);

  if (params.userId) {
    await prisma.user.updateMany({
      where: { id: params.userId },
      data: {
        plan: params.plan,
        aiCreditsLimit,
        ...(params.customerId ? { stripeCustomerId: params.customerId } : {}),
        stripeSubscriptionId: params.subscriptionId ?? null,
      },
    });
    return;
  }

  if (params.customerId) {
    await prisma.user.updateMany({
      where: { stripeCustomerId: params.customerId },
      data: {
        plan: params.plan,
        aiCreditsLimit,
        stripeSubscriptionId: params.subscriptionId ?? null,
      },
    });
  }
}

export async function POST(req: Request) {
  try {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json(
        {
          error:
            "STRIPE_WEBHOOK_SECRET is not configured. Run `stripe listen --forward-to http://localhost:3000/api/webhooks/stripe` and add the whsec_ secret to .env.",
        },
        { status: 503 }
      );
    }

    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      return NextResponse.json(
        { error: "Missing stripe-signature header." },
        { status: 400 }
      );
    }

    const rawBody = await req.text();
    const stripe = getStripeClient();

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err) {
      console.error("[POST /api/webhooks/stripe] Signature verification failed:", err);
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature." },
        { status: 400 }
      );
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "subscription") break;

        const userId = session.metadata?.userId ?? null;
        const customerId =
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id ?? null;
        const subscriptionId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription?.id ?? null;

        const plan = resolvePlanFromMetadataOrPrice(
          session.metadata?.plan,
          null,
          session.amount_total
        );

        await updateUserSubscription({
          userId,
          customerId,
          subscriptionId,
          plan,
        });
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
        const userId = sub.metadata?.userId ?? null;
        const item = sub.items.data[0];
        const priceId = item?.price?.id ?? null;
        const unitAmount = item?.price?.unit_amount ?? null;

        const isActive =
          sub.status === "active" ||
          sub.status === "trialing" ||
          sub.status === "past_due";

        const resolvedPlan = isActive
          ? resolvePlanFromMetadataOrPrice(
              sub.metadata?.plan,
              priceId,
              unitAmount
            )
          : Plan.STARTER;

        await updateUserSubscription({
          userId,
          customerId,
          subscriptionId: isActive ? sub.id : null,
          plan: resolvedPlan,
        });
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : sub.customer?.id;
        const userId = sub.metadata?.userId ?? null;

        await updateUserSubscription({
          userId,
          customerId,
          subscriptionId: null,
          plan: Plan.STARTER,
        });
        break;
      }

      default:
        break;
    }

    return NextResponse.json({ received: true, type: event.type });
  } catch (error) {
    if (error instanceof StripeConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[POST /api/webhooks/stripe] Error:", error);
    return NextResponse.json(
      { error: "Failed to process Stripe webhook." },
      { status: 500 }
    );
  }
}
