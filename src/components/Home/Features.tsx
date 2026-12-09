import {
  BarChart3Icon,
  CalendarDaysIcon,
  HashIcon,
  Share2Icon,
  Wand2Icon,
  ZapIcon,
} from "lucide-react";

export default function Features() {
  return (
    <section
      id="features"
      className="py-20 lg:py-28 border-t border-[#F3EAE3] bg-[#FFF8F3]"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        {/* Asymmetric editorial section header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mb-14">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFFFF] border border-[#EFE4DC] text-xs font-bold uppercase tracking-wider text-[#FF5A5F]">
              <ZapIcon className="size-3.5 text-[#FFB400]" />
              Built for Momentum
            </span>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-[42px] leading-tight tracking-tight text-[#2D2A32]">
              Everything you need to publish{" "}
              <span className="text-[#FF5A5F]">without the chaos.</span>
            </h2>
          </div>
          <p className="lg:col-span-5 text-base text-[#635E6B] leading-relaxed lg:pb-1">
            Replace messy spreadsheets and last-minute drafts with a calm,
            opinionated studio that turns rough ideas into scheduled multi-channel
            campaigns.
          </p>
        </div>

        {/* Asymmetric Editorial Bento Grid (no generic flat 3-column boilerplate) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Featured Large Card 1 (7 cols) */}
          <div className="md:col-span-7 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-center justify-center size-11 rounded-xl bg-[#FF5A5F]/10 text-[#FF5A5F] mb-5">
                <Wand2Icon className="size-5" />
              </div>
              <h3 className="font-heading font-bold text-xl sm:text-2xl text-[#2D2A32] mb-2.5">
                AI Content Studio that sounds like you
              </h3>
              <p className="text-sm sm:text-base text-[#635E6B] leading-relaxed max-w-lg">
                Start from a single bullet point or link. Choose your voice —
                Conversational, Storyteller, or Witty — and generate ready-to-post
                copy paired with bespoke editorial visuals.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-4 border-t border-[#F3EAE3]">
              {["Tone memory", "Auto-hashtags", "Paired visuals", "One-click queue"].map(
                (chip) => (
                  <span
                    key={chip}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF8F3] text-[#2D2A32] border border-[#EFE4DC]"
                  >
                    {chip}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Featured Card 2 (5 cols) */}
          <div className="md:col-span-5 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-center justify-center size-11 rounded-xl bg-[#FFB400]/15 text-[#8A5F00] mb-5">
                <CalendarDaysIcon className="size-5" />
              </div>
              <h3 className="font-heading font-bold text-xl text-[#2D2A32] mb-2.5">
                Smart Time Slots
              </h3>
              <p className="text-sm text-[#635E6B] leading-relaxed">
                Queue posts once and let Scheduler automatically target your
                audience&apos;s highest-engagement windows across timezones.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#FFF8F3] border border-[#EFE4DC] flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-[#2D2A32]">
                  Best Window Today
                </div>
                <div className="text-xs text-[#635E6B] mt-0.5">
                  LinkedIn &amp; X · 2:30 PM EST
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#FFB400]/20 text-[#8A5F00]">
                +31% reach
              </span>
            </div>
          </div>

          {/* Second Row: 3 varied tactile cards (4 + 4 + 4 with distinct content hierarchy) */}
          <div className="md:col-span-4 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all p-7">
            <div className="inline-flex items-center justify-center size-10 rounded-xl bg-[#FF5A5F]/10 text-[#FF5A5F] mb-4">
              <Share2Icon className="size-5" />
            </div>
            <h3 className="font-heading font-bold text-lg text-[#2D2A32] mb-2">
              Unified Multi-Channel
            </h3>
            <p className="text-sm text-[#635E6B] leading-relaxed">
              Connect X, LinkedIn, Instagram, and Facebook in seconds. Adapt one
              idea for every channel without copy-pasting.
            </p>
          </div>

          <div className="md:col-span-4 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all p-7">
            <div className="inline-flex items-center justify-center size-10 rounded-xl bg-[#FFB400]/15 text-[#8A5F00] mb-4">
              <BarChart3Icon className="size-5" />
            </div>
            <h3 className="font-heading font-bold text-lg text-[#2D2A32] mb-2">
              Calm Activity Ledger
            </h3>
            <p className="text-sm text-[#635E6B] leading-relaxed">
              Track published posts, upcoming slots, and weekly streaks at a
              glance — with zero noisy vanity charts.
            </p>
          </div>

          <div className="md:col-span-4 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all p-7">
            <div className="inline-flex items-center justify-center size-10 rounded-xl bg-[#F3EAE3] text-[#2D2A32] mb-4">
              <HashIcon className="size-5" />
            </div>
            <h3 className="font-heading font-bold text-lg text-[#2D2A32] mb-2">
              Context-Aware Hashtags
            </h3>
            <p className="text-sm text-[#635E6B] leading-relaxed">
              Automatically surface high-signal niche tags tailored to each
              platform so your content reaches the right readers.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
