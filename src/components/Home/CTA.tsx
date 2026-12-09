import Link from "next/link";
import { ArrowRightIcon, SparklesIcon } from "lucide-react";

export default function CTA() {
  return (
    <section className="py-20 lg:py-24 bg-[#FFF8F3] border-t border-[#F3EAE3]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-[#FFFFFF] border border-[#EFE4DC] shadow-[0_18px_50px_rgba(45,42,50,0.06)] p-10 sm:p-16">
          {/* Warm sunlit corner highlights */}
          <div
            aria-hidden="true"
            className="absolute -top-24 -right-24 size-80 rounded-full bg-[#FFB400]/15 blur-3xl pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-24 -left-24 size-80 rounded-full bg-[#FF5A5F]/12 blur-3xl pointer-events-none"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF8F3] border border-[#EFE4DC] text-xs font-bold uppercase tracking-wider text-[#FF5A5F]">
                <SparklesIcon className="size-3.5 text-[#FFB400]" />
                Ready when you are
              </span>
              <h2 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-tight tracking-tight text-[#2D2A32]">
                Put your social calendar on{" "}
                <span className="text-[#FF5A5F]">calm autopilot.</span>
              </h2>
              <p className="text-base text-[#635E6B] max-w-xl leading-relaxed">
                Join creators, founders, and boutique teams who plan their whole
                week in one warm, focused studio.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-3">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 bg-[#FF5A5F] hover:bg-[#E0484D] text-white font-bold text-[15px] px-8 py-4 rounded-full shadow-[0_10px_26px_rgba(255,90,95,0.28)] transition-all hover:-translate-y-0.5"
              >
                Create Free Account
                <ArrowRightIcon className="size-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 bg-[#FFF8F3] hover:bg-[#F3EAE3]/60 text-[#2D2A32] font-bold text-sm px-7 py-3.5 rounded-full border border-[#EFE4DC] transition-all"
              >
                Preview Live Workspace
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
