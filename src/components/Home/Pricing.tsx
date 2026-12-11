"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckIcon,
  CircleCheckBigIcon,
  Loader2Icon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

type PaidPlanKey = "plus" | "pro_plus";

interface PricingPlan {
  name: string;
  planKey: PaidPlanKey | null;
  monthlyPrice: number;
  annualPrice: number;
  description: string;
  features: string[];
  cta: string;
  href: string;
  highlight: boolean;
}

const pricingPlans: PricingPlan[] = [
  {
    name: "Starter",
    planKey: null,
    monthlyPrice: 0,
    annualPrice: 0,
    description:
      "Ideal for solo creators building a steady weekly publishing rhythm.",
    features: [
      "2 connected social accounts",
      "15 scheduled posts / month",
      "AI Composer (15 credits / mo)",
      "Activity ledger & basic queue",
    ],
    cta: "Start Free",
    href: "/login",
    highlight: false,
  },
  {
    name: "Plus",
    planKey: "plus",
    monthlyPrice: 15,
    annualPrice: 12,
    description:
      "Everything growing creators and founders need to run on autopilot.",
    features: [
      "4 connected social accounts",
      "Unlimited scheduled posts",
      "AI Composer (250 credits / mo)",
      "Smart Time Slots & auto-hashtags",
      "Priority email & chat support",
    ],
    cta: "Upgrade to Plus",
    href: "/login",
    highlight: true,
  },
  {
    name: "Pro Plus",
    planKey: "pro_plus",
    monthlyPrice: 30,
    annualPrice: 24,
    description:
      "Built for boutique studios and brand teams managing multiple channels.",
    features: [
      "10 connected social accounts",
      "Everything in Plus",
      "5 team seats included",
      "Unlimited AI Composer credits",
      "Custom brand voice profiles",
    ],
    cta: "Upgrade to Pro Plus",
    href: "/login",
    highlight: false,
  },
];

export default function Pricing() {
  const router = useRouter();
  const [annual, setAnnual] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<PaidPlanKey | null>(null);

  // When the user comes back with the browser Back button (from /login or
  // from Stripe), the page can be restored with its old state, which leaves
  // the "Redirecting to Stripe..." spinner running forever. Reset it here.
  useEffect(() => {
    const resetLoading = () => setLoadingPlan(null);
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) resetLoading();
    };

    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("popstate", resetLoading);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("popstate", resetLoading);
    };
  }, []);

  const handleCheckout = async (planKey: PaidPlanKey) => {
    setLoadingPlan(planKey);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: planKey,
          interval: annual ? "annual" : "monthly",
        }),
      });

      if (res.status === 401) {
        setLoadingPlan(null);
        router.push("/login");
        return;
      }

      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };

      if (!res.ok || !data.url) {
        throw new Error(data.error ?? "Unable to start Stripe checkout.");
      }

      window.location.assign(data.url);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to start checkout."
      );
      setLoadingPlan(null);
    }
  };

  return (
    <section
      id="pricing"
      className="py-20 lg:py-28 bg-[#FFFFFF] border-t border-[#F3EAE3]"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-14">
          <div className="space-y-4 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF8F3] border border-[#EFE4DC] text-xs font-bold uppercase tracking-wider text-[#FF5A5F]">
              <CircleCheckBigIcon className="size-3.5 text-[#FFB400]" />
              Transparent Pricing
            </span>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-[42px] leading-tight tracking-tight text-[#2D2A32]">
              Simple plans for every{" "}
              <span className="text-[#FF5A5F]">stage of growth.</span>
            </h2>
            <p className="text-base text-[#635E6B]">
              Start free with zero friction. Upgrade or pause anytime with one
              click.
            </p>
          </div>

          {/* Warm Billing Switch */}
          <div className="inline-flex items-center gap-2 p-1.5 rounded-full bg-[#FFF8F3] border border-[#EFE4DC] self-start md:self-auto">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                !annual
                  ? "bg-[#FFFFFF] text-[#2D2A32] shadow-sm"
                  : "text-[#635E6B] hover:text-[#2D2A32]"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                annual
                  ? "bg-[#FFFFFF] text-[#2D2A32] shadow-sm"
                  : "text-[#635E6B] hover:text-[#2D2A32]"
              }`}
            >
              Yearly
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFB400]/20 text-[#8A5F00]">
                Save 20%
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {pricingPlans.map((plan) => {
            const price = annual ? plan.annualPrice : plan.monthlyPrice;
            const isBusy = plan.planKey !== null && loadingPlan === plan.planKey;
            return (
              <div
                key={plan.name}
                className={`rounded-2xl p-8 flex flex-col justify-between gap-7 relative transition-all ${
                  plan.highlight
                    ? "bg-[#FFF8F3] border-2 border-[#FF5A5F] shadow-[0_18px_48px_rgba(255,90,95,0.12)]"
                    : "bg-[#FFFFFF] border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)]"
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3.5 left-8 inline-flex items-center gap-1.5 bg-[#FFB400] text-[#2D2A32] text-xs font-extrabold uppercase tracking-wider px-3.5 py-1 rounded-full shadow-sm">
                    <SparklesIcon className="size-3" />
                    Most Popular
                  </div>
                )}

                <div>
                  <div className="text-sm font-bold text-[#FF5A5F] mb-2">
                    {plan.name}
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-heading font-extrabold text-4xl text-[#2D2A32] tabular-nums">
                      {price === 0 ? "Free" : `$${price}`}
                    </span>
                    {price > 0 && (
                      <span className="text-sm font-semibold text-[#635E6B]">
                        / month
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#635E6B] mt-3 leading-relaxed">
                    {plan.description}
                  </p>

                  <ul className="mt-6 pt-6 border-t border-[#F3EAE3] space-y-3">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-sm text-[#2D2A32]"
                      >
                        <span
                          className={`mt-0.5 size-5 rounded-full flex items-center justify-center shrink-0 ${
                            plan.highlight
                              ? "bg-[#FF5A5F] text-white"
                              : "bg-[#FFB400]/20 text-[#8A5F00]"
                          }`}
                        >
                          <CheckIcon className="size-3 stroke-[3]" />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {plan.planKey ? (
                  <button
                    type="button"
                    disabled={loadingPlan !== null}
                    onClick={() => handleCheckout(plan.planKey!)}
                    className={`w-full inline-flex items-center justify-center gap-2 text-center font-bold text-sm px-6 py-3.5 rounded-full transition-all disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] focus-visible:ring-offset-2 ${
                      plan.highlight
                        ? "bg-[#FF5A5F] hover:bg-[#E0484D] text-white shadow-[0_8px_24px_rgba(255,90,95,0.28)]"
                        : "bg-[#FFF8F3] hover:bg-[#2D2A32] text-[#2D2A32] hover:text-white border border-[#EFE4DC]"
                    }`}
                  >
                    {isBusy && <Loader2Icon className="size-4 animate-spin" />}
                    {isBusy ? "Redirecting to Stripe..." : plan.cta}
                  </button>
                ) : (
                  <Link
                    href={plan.href}
                    className="w-full text-center font-bold text-sm px-6 py-3.5 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] focus-visible:ring-offset-2 bg-[#FFF8F3] hover:bg-[#2D2A32] text-[#2D2A32] hover:text-white border border-[#EFE4DC]"
                  >
                    {plan.cta}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
