"use client";

import { Suspense, useState } from "react";
import { SignIn, SignUp } from "@clerk/nextjs";
import { CheckIcon, FlameIcon, SparklesIcon } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const clerkAppearance = {
  variables: {
    colorPrimary: "#FF5A5F",
    colorText: "#2D2A32",
    colorTextSecondary: "#635E6B",
    colorBackground: "#FFFFFF",
    colorInputBackground: "#FFF8F3",
    colorInputText: "#2D2A32",
    borderRadius: "0.75rem",
  },
  elements: {
    cardBox: "shadow-none w-full",
    card: "shadow-none border-0 p-0 bg-transparent",
    headerTitle: "font-heading text-[#2D2A32]",
    headerSubtitle: "text-[#635E6B]",
    formButtonPrimary:
      "bg-[#FF5A5F] hover:bg-[#E0484D] rounded-full font-bold shadow-[0_8px_24px_rgba(255,90,95,0.24)]",
    footer: "hidden",
  },
};

export default function LoginPage() {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");

  return (
    <div className="min-h-screen bg-[#FFF8F3] flex items-center justify-center p-5 sm:p-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-[#FFFFFF] rounded-3xl border border-[#EFE4DC] shadow-[0_18px_50px_rgba(45,42,50,0.06)] overflow-hidden">
        {/* Left Warm Editorial Panel */}
        <div className="hidden lg:flex lg:col-span-5 bg-[#FFF8F3] border-r border-[#F3EAE3] p-10 flex-col justify-between">
          <div className="space-y-6">
            <BrandLogo href="/" size="md" />
            <div className="space-y-3 pt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF] border border-[#EFE4DC] text-[11px] font-bold uppercase tracking-wider text-[#FF5A5F]">
                <SparklesIcon className="size-3 text-[#FFB400]" />
                Creator Studio
              </span>
              <h2 className="font-heading font-bold text-2xl leading-snug text-[#2D2A32]">
                Your calm command center for every social channel.
              </h2>
              <p className="text-sm text-[#635E6B] leading-relaxed">
                Draft in your natural voice, attach visuals, and schedule an
                entire week in one focused sitting.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#EFE4DC] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#2D2A32] inline-flex items-center gap-1.5">
                  <FlameIcon className="size-3.5 text-[#FFB400]" />
                  Weekly Consistency
                </span>
                <span className="font-bold text-[#FF5A5F]">+42% reach</span>
              </div>
              <p className="text-xs text-[#635E6B]">
                Teams on Scheduler publish 3.2× more consistently after their
                first week.
              </p>
            </div>

            <ul className="space-y-2 text-xs font-semibold text-[#635E6B]">
              {[
                "OAuth verified publishing",
                "Zero spammy auto-DMs",
                "Cancel anytime",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="size-4 rounded-full bg-[#FFB400]/20 text-[#8A5F00] flex items-center justify-center">
                    <CheckIcon className="size-2.5 stroke-[3]" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Clerk Auth Panel */}
        <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
          <div className="lg:hidden mb-6">
            <BrandLogo href="/" size="md" />
          </div>

          {/* Mode Toggle */}
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FFF8F3] border border-[#EFE4DC] self-start mb-6">
            <button
              type="button"
              onClick={() => setMode("sign-in")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                mode === "sign-in"
                  ? "bg-[#FFFFFF] text-[#2D2A32] shadow-xs"
                  : "text-[#635E6B] hover:text-[#2D2A32]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("sign-up")}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                mode === "sign-up"
                  ? "bg-[#FFFFFF] text-[#2D2A32] shadow-xs"
                  : "text-[#635E6B] hover:text-[#2D2A32]"
              }`}
            >
              Create Account
            </button>
          </div>

          <Suspense
            fallback={
              <div className="py-12 text-center text-sm text-[#635E6B]">
                Loading authentication...
              </div>
            }
          >
            {mode === "sign-in" ? (
              <SignIn
                routing="hash"
                fallbackRedirectUrl="/dashboard"
                appearance={clerkAppearance}
              />
            ) : (
              <SignUp
                routing="hash"
                fallbackRedirectUrl="/dashboard"
                appearance={clerkAppearance}
              />
            )}
          </Suspense>
        </div>
      </div>
    </div>
  );
}
