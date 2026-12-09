import { CheckCircle2Icon, Link2Icon, SendIcon, Wand2Icon } from "lucide-react";

const steps = [
  {
    step: "01",
    icon: Link2Icon,
    title: "Connect your social channels",
    description:
      "Authorize X, LinkedIn, Instagram, and Facebook via OAuth in under two minutes. Your brand handles stay synced automatically.",
    badge: "2-min setup",
  },
  {
    step: "02",
    icon: Wand2Icon,
    title: "Draft with AI or write directly",
    description:
      "Drop a rough idea into the AI Composer, pick your brand tone, and generate crisp copy plus matching visuals ready for review.",
    badge: "Voice-matched",
  },
  {
    step: "03",
    icon: SendIcon,
    title: "Queue once, publish on autopilot",
    description:
      "Pick a Smart Time Slot or custom schedule. Scheduler publishes cleanly on time and logs every delivery to your workspace.",
    badge: "98.4% on-time",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="py-20 lg:py-28 bg-[#FFFFFF] border-t border-[#F3EAE3]"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-16 space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF8F3] border border-[#EFE4DC] text-xs font-bold uppercase tracking-wider text-[#FF5A5F]">
            <CheckCircle2Icon className="size-3.5 text-[#FFB400]" />
            Three Calm Steps
          </span>
          <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-[42px] leading-tight tracking-tight text-[#2D2A32]">
            From rough idea to published week{" "}
            <span className="text-[#FF5A5F]">in 15 minutes.</span>
          </h2>
          <p className="text-base text-[#635E6B] leading-relaxed">
            No complex automation trees or steep onboarding. Just connect your
            profiles, batch your voice, and let the queue carry the rhythm.
          </p>
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Connecting warm line on desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-11 left-12 right-12 h-px bg-[#EFE4DC]"
          />

          {steps.map((s) => (
            <div
              key={s.step}
              className="relative bg-[#FFF8F3]/70 rounded-2xl border border-[#EFE4DC] p-7 hover:bg-[#FFFFFF] hover:shadow-[0_14px_36px_rgb(45,42,50,0.06)] hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-6"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="size-12 rounded-2xl bg-[#FFFFFF] border border-[#EFE4DC] shadow-[0_4px_14px_rgba(45,42,50,0.04)] flex items-center justify-center">
                    <s.icon className="size-5 text-[#FF5A5F]" />
                  </div>
                  <span className="font-heading font-extrabold text-3xl text-[#EFE4DC] select-none">
                    {s.step}
                  </span>
                </div>
                <h3 className="font-heading font-bold text-xl text-[#2D2A32] mb-2.5">
                  {s.title}
                </h3>
                <p className="text-sm text-[#635E6B] leading-relaxed">
                  {s.description}
                </p>
              </div>

              <div className="pt-4 border-t border-[#F3EAE3] flex items-center justify-between">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FFB400]/15 text-[#8A5F00]">
                  {s.badge}
                </span>
                <span className="text-xs font-semibold text-[#635E6B]">
                  Step {s.step} of 03
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
