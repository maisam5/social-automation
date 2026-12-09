import Stripe from "stripe";
import { Plan } from "@prisma/client";

export type PaidPlanKey = "plus" | "pro_plus";
export type BillingInterval = "monthly" | "annual";

export class StripeConfigError extends Error {
  constructor(
    message = "Stripe secret key is not configured (set STRIPE_SECRET_KEY or STRIPE_KEY_SECRET in .env)."
  ) {
    super(message);
    this.name = "StripeConfigError";
  }
}

let cachedStripe: Stripe | null = null;

export function getStripeClient(): Stripe {
  const secretKey =
    process.env.STRIPE_SECRET_KEY || process.env.STRIPE_KEY_SECRET;
  if (!secretKey) {
    throw new StripeConfigError();
  }
  if (!cachedStripe) {
    cachedStripe = new Stripe(secretKey);
  }
  return cachedStripe;
}

export interface PaidPlanConfig {
  key: PaidPlanKey;
  prismaPlan: Plan;
  name: string;
  description: string;
  monthlyAmountCents: number;
  annualAmountCents: number;
  monthlyPriceIdEnv: string;
  annualPriceIdEnv: string;
}

export const PAID_PLANS: Record<PaidPlanKey, PaidPlanConfig> = {
  plus: {
    key: "plus",
    prismaPlan: Plan.PRO_STUDIO,
    name: "Scheduler Plus",
    description: "Up to 4 connected social accounts, unlimited scheduled posts, and 250 AI credits/mo.",
    monthlyAmountCents: 1500, // $15/mo
    annualAmountCents: 14400, // $12/mo billed annually ($144/yr)
    monthlyPriceIdEnv: "STRIPE_PLUS_MONTHLY_PRICE_ID",
    annualPriceIdEnv: "STRIPE_PLUS_ANNUAL_PRICE_ID",
  },
  pro_plus: {
    key: "pro_plus",
    prismaPlan: Plan.AGENCY,
    name: "Scheduler Pro Plus",
    description: "Up to 10 connected social accounts, unlimited AI credits, and 5 team seats.",
    monthlyAmountCents: 3000, // $30/mo
    annualAmountCents: 28800, // $24/mo billed annually ($288/yr)
    monthlyPriceIdEnv: "STRIPE_PRO_PLUS_MONTHLY_PRICE_ID",
    annualPriceIdEnv: "STRIPE_PRO_PLUS_ANNUAL_PRICE_ID",
  },
};

export function buildCheckoutLineItem(
  planKey: PaidPlanKey,
  interval: BillingInterval
): Stripe.Checkout.SessionCreateParams.LineItem {
  const cfg = PAID_PLANS[planKey];
  const envPriceId =
    interval === "annual"
      ? process.env[cfg.annualPriceIdEnv]
      : process.env[cfg.monthlyPriceIdEnv];

  if (envPriceId && envPriceId.startsWith("price_")) {
    return {
      price: envPriceId,
      quantity: 1,
    };
  }

  return {
    price_data: {
      currency: "usd",
      unit_amount:
        interval === "annual" ? cfg.annualAmountCents : cfg.monthlyAmountCents,
      recurring: {
        interval: interval === "annual" ? "year" : "month",
      },
      product_data: {
        name: `${cfg.name} (${interval === "annual" ? "Yearly" : "Monthly"})`,
        description: cfg.description,
      },
    },
    quantity: 1,
  };
}

export function resolvePlanFromMetadataOrPrice(
  metadataPlan?: string | null,
  priceId?: string | null,
  unitAmount?: number | null
): Plan {
  if (metadataPlan === "plus" || metadataPlan === "PRO_STUDIO") {
    return Plan.PRO_STUDIO;
  }
  if (metadataPlan === "pro_plus" || metadataPlan === "AGENCY") {
    return Plan.AGENCY;
  }

  if (priceId) {
    if (
      priceId === process.env.STRIPE_PLUS_MONTHLY_PRICE_ID ||
      priceId === process.env.STRIPE_PLUS_ANNUAL_PRICE_ID ||
      priceId === process.env.STRIPE_PRO_MONTHLY_PRICE_ID ||
      priceId === process.env.STRIPE_PRO_ANNUAL_PRICE_ID
    ) {
      return Plan.PRO_STUDIO;
    }
    if (
      priceId === process.env.STRIPE_PRO_PLUS_MONTHLY_PRICE_ID ||
      priceId === process.env.STRIPE_PRO_PLUS_ANNUAL_PRICE_ID ||
      priceId === process.env.STRIPE_AGENCY_MONTHLY_PRICE_ID ||
      priceId === process.env.STRIPE_AGENCY_ANNUAL_PRICE_ID
    ) {
      return Plan.AGENCY;
    }
  }

  if (typeof unitAmount === "number") {
    if (unitAmount >= 2800) {
      return Plan.AGENCY;
    }
    if (unitAmount >= 1000) {
      return Plan.PRO_STUDIO;
    }
  }

  return Plan.STARTER;
}
