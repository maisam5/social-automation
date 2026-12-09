import type { Plan } from "@prisma/client";

export interface PlanEntitlements {
  label: string;
  maxConnectedAccounts: number | null; // null = unlimited
  maxScheduledPostsPerMonth: number | null;
  aiCreditsPerMonth: number | null; // null = unlimited
  teamSeats: number;
}

export const PLAN_LIMITS: Record<Plan, PlanEntitlements> = {
  STARTER: {
    label: "Starter",
    maxConnectedAccounts: 2,
    maxScheduledPostsPerMonth: 15,
    aiCreditsPerMonth: 15,
    teamSeats: 1,
  },
  PRO_STUDIO: {
    label: "Plus",
    maxConnectedAccounts: 4,
    maxScheduledPostsPerMonth: null,
    aiCreditsPerMonth: 250,
    teamSeats: 1,
  },
  AGENCY: {
    label: "Pro Plus",
    maxConnectedAccounts: 10,
    maxScheduledPostsPerMonth: null,
    aiCreditsPerMonth: null,
    teamSeats: 5,
  },
};

export function getPlanLimits(plan: Plan): PlanEntitlements {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS.STARTER;
}

export function getAiCreditsLimitForPlan(plan: Plan): number {
  const limit = getPlanLimits(plan).aiCreditsPerMonth;
  // Represent unlimited as 999999 in integer DB column while still checking plan === "AGENCY"
  return limit === null ? 999999 : limit;
}

export function checkAccountConnectionLimit(
  plan: Plan,
  currentConnectedCount: number
): { allowed: boolean; reason?: string } {
  const { maxConnectedAccounts, label } = getPlanLimits(plan);
  if (
    maxConnectedAccounts !== null &&
    currentConnectedCount >= maxConnectedAccounts
  ) {
    const upgradeHint =
      plan === "STARTER"
        ? "Upgrade to Plus ($15/mo for 4 accounts) or Pro Plus ($30/mo for 10 accounts)."
        : plan === "PRO_STUDIO"
        ? "Upgrade to Pro Plus ($30/mo) for up to 10 connected accounts."
        : "You have reached your plan's connected account limit.";

    return {
      allowed: false,
      reason: `Your ${label} plan allows up to ${maxConnectedAccounts} connected social accounts. ${upgradeHint}`,
    };
  }
  return { allowed: true };
}

export function checkMonthlyScheduleLimit(
  plan: Plan,
  scheduledThisMonth: number
): { allowed: boolean; reason?: string } {
  const { maxScheduledPostsPerMonth, label } = getPlanLimits(plan);
  if (
    maxScheduledPostsPerMonth !== null &&
    scheduledThisMonth >= maxScheduledPostsPerMonth
  ) {
    return {
      allowed: false,
      reason: `Your ${label} plan includes ${maxScheduledPostsPerMonth} scheduled posts per month. Upgrade to Plus ($15/mo) for unlimited scheduling.`,
    };
  }
  return { allowed: true };
}

export function checkAiCreditsLimit(
  plan: Plan,
  creditsUsed: number,
  creditsLimit: number
): { allowed: boolean; remaining: number | null; reason?: string } {
  if (plan === "AGENCY") {
    return { allowed: true, remaining: null };
  }

  const effectiveLimit = creditsLimit || getAiCreditsLimitForPlan(plan);
  if (creditsUsed >= effectiveLimit) {
    return {
      allowed: false,
      remaining: 0,
      reason: `You have used all ${effectiveLimit} AI Composer credits for this billing cycle. Upgrade your plan for more credits.`,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, effectiveLimit - creditsUsed),
  };
}
