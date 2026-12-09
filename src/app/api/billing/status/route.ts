import { NextResponse } from "next/server";
import { Plan } from "@prisma/client";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAiCreditsLimitForPlan, getPlanLimits } from "@/lib/limits";
import {
  getStripeClient,
  resolvePlanFromMetadataOrPrice,
} from "@/lib/stripe";

export async function GET(req: Request) {
  try {
    let user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("session_id");
    const forceSync = searchParams.get("sync") === "true";

    // Sync active subscription from Stripe if returning from checkout, forced,
    // or if the user has a Stripe customer ID while still on STARTER locally.
    const hasStripeKey = Boolean(
      process.env.STRIPE_SECRET_KEY || process.env.STRIPE_KEY_SECRET
    );

    if (
      hasStripeKey &&
      (sessionId || forceSync || (user.stripeCustomerId && user.plan === Plan.STARTER))
    ) {
      try {
        const stripe = getStripeClient();
        let resolvedPlan: Plan | null = null;
        let resolvedSubId: string | null = user.stripeSubscriptionId;
        let resolvedCustomerId: string | null = user.stripeCustomerId;

        if (sessionId) {
          const session = await stripe.checkout.sessions.retrieve(sessionId, {
            expand: ["subscription"],
          });

          const sessionCustomerId =
            typeof session.customer === "string"
              ? session.customer
              : session.customer?.id ?? null;

          // Ensure session belongs to this user
          const matchesUser =
            session.metadata?.userId === user.id ||
            (user.stripeCustomerId && sessionCustomerId === user.stripeCustomerId);

          if (matchesUser && session.payment_status === "paid") {
            resolvedCustomerId = sessionCustomerId ?? resolvedCustomerId;
            resolvedSubId =
              typeof session.subscription === "string"
                ? session.subscription
                : session.subscription?.id ?? resolvedSubId;

            resolvedPlan = resolvePlanFromMetadataOrPrice(
              session.metadata?.plan,
              null,
              session.amount_total
            );
          }
        }

        if (!resolvedPlan && resolvedCustomerId) {
          const subs = await stripe.subscriptions.list({
            customer: resolvedCustomerId,
            status: "all",
            limit: 5,
          });

          const activeSub = subs.data.find(
            (s) =>
              s.status === "active" ||
              s.status === "trialing" ||
              s.status === "past_due"
          );

          if (activeSub) {
            const item = activeSub.items.data[0];
            resolvedSubId = activeSub.id;
            resolvedPlan = resolvePlanFromMetadataOrPrice(
              activeSub.metadata?.plan,
              item?.price?.id ?? null,
              item?.price?.unit_amount ?? null
            );
          } else if (forceSync) {
            resolvedPlan = Plan.STARTER;
            resolvedSubId = null;
          }
        }

        if (
          resolvedPlan &&
          (resolvedPlan !== user.plan ||
            resolvedSubId !== user.stripeSubscriptionId ||
            resolvedCustomerId !== user.stripeCustomerId)
        ) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: {
              plan: resolvedPlan,
              aiCreditsLimit: getAiCreditsLimitForPlan(resolvedPlan),
              stripeSubscriptionId: resolvedSubId,
              ...(resolvedCustomerId
                ? { stripeCustomerId: resolvedCustomerId }
                : {}),
            },
          });
        }
      } catch (syncErr) {
        console.warn("[GET /api/billing/status] Stripe sync skipped:", syncErr);
      }
    }

    const limits = getPlanLimits(user.plan);

    return NextResponse.json({
      plan: user.plan,
      planLabel: limits.label,
      maxConnectedAccounts: limits.maxConnectedAccounts,
      maxScheduledPostsPerMonth: limits.maxScheduledPostsPerMonth,
      aiCreditsPerMonth: limits.aiCreditsPerMonth,
      hasActiveSubscription: Boolean(user.stripeSubscriptionId),
      hasBillingAccount: Boolean(user.stripeCustomerId),
    });
  } catch (error) {
    console.error("[GET /api/billing/status] Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch billing status." },
      { status: 500 }
    );
  }
}
