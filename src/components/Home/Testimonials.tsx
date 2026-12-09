import { QuoteIcon, StarIcon } from "lucide-react";

const featuredTestimonial = {
  name: "Sarah Lindholm",
  role: "Head of Brand, Atelier Nord",
  avatar: "SL",
  metric: "11 hrs saved / week",
  quote:
    "Scheduler replaced three bloated tools for our marketing team. Every Monday morning we draft a full week of LinkedIn essays and Instagram carousels in forty minutes—and the AI actually respects our editorial voice instead of sounding robotic.",
};

const secondaryTestimonials = [
  {
    name: "Marcus Chen",
    role: "Independent Product Creator",
    avatar: "MC",
    avatarBg: "bg-[#FF5A5F] text-white",
    metric: "3.2× posting streak",
    text: "I used to dread writing captions at 9 PM. Now I queue a whole week in one sunlit coffee session and watch my audience grow steadily.",
  },
  {
    name: "Priya Deshmukh",
    role: "Co-founder, Harvestly",
    avatar: "PD",
    avatarBg: "bg-[#FFB400] text-[#2D2A32]",
    metric: "+48% organic reach",
    text: "Finally a social automation studio that feels calm and intentional. The activity ledger shows exactly what went live and what is queued next.",
  },
];

export default function Testimonials() {
  return (
    <section
      id="testimonials"
      className="py-20 lg:py-28 bg-[#FFF8F3] border-t border-[#F3EAE3]"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFFFF] border border-[#EFE4DC] text-xs font-bold uppercase tracking-wider text-[#FF5A5F]">
              <StarIcon className="size-3.5 fill-[#FFB400] text-[#FFB400]" />
              Creator Stories
            </span>
            <h2 className="font-heading font-bold text-3xl sm:text-4xl lg:text-[42px] leading-tight tracking-tight text-[#2D2A32]">
              Trusted by calm, consistent{" "}
              <span className="text-[#FF5A5F]">creators &amp; teams.</span>
            </h2>
          </div>

          <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#FFFFFF] border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] self-start md:self-auto">
            <div className="flex items-center gap-0.5 text-[#FFB400]">
              {Array.from({ length: 5 }).map((_, idx) => (
                <StarIcon key={idx} className="size-4 fill-[#FFB400]" />
              ))}
            </div>
            <span className="text-xs font-bold text-[#2D2A32]">
              4.9/5 from 1,400+ studios
            </span>
          </div>
        </div>

        {/* Asymmetric 12-col editorial testimonial layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Large editorial feature quote (7 cols) */}
          <div className="lg:col-span-7 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="inline-flex items-center justify-center size-11 rounded-xl bg-[#FFF8F3] border border-[#EFE4DC] text-[#FF5A5F]">
                <QuoteIcon className="size-5" />
              </div>
              <p className="font-heading font-semibold text-xl sm:text-2xl leading-snug text-[#2D2A32]">
                &ldquo;{featuredTestimonial.quote}&rdquo;
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#F3EAE3]">
              <div className="flex items-center gap-3.5">
                <div className="size-11 rounded-full bg-[#2D2A32] text-[#FFF8F3] flex items-center justify-center font-heading font-bold text-sm">
                  {featuredTestimonial.avatar}
                </div>
                <div>
                  <div className="text-sm font-bold text-[#2D2A32]">
                    {featuredTestimonial.name}
                  </div>
                  <div className="text-xs text-[#635E6B]">
                    {featuredTestimonial.role}
                  </div>
                </div>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FFB400]/15 text-[#8A5F00] border border-[#FFB400]/30">
                {featuredTestimonial.metric}
              </span>
            </div>
          </div>

          {/* Stacked secondary quotes (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {secondaryTestimonials.map((t) => (
              <div
                key={t.name}
                className="flex-1 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all p-7 flex flex-col justify-between gap-5"
              >
                <p className="text-sm sm:text-[15px] text-[#2D2A32] leading-relaxed">
                  &ldquo;{t.text}&rdquo;
                </p>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#F3EAE3]">
                  <div className="flex items-center gap-3">
                    <div
                      className={`size-9 rounded-full ${t.avatarBg} flex items-center justify-center font-heading font-bold text-xs shrink-0`}
                    >
                      {t.avatar}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#2D2A32]">
                        {t.name}
                      </div>
                      <div className="text-xs text-[#635E6B]">{t.role}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FFF8F3] border border-[#EFE4DC] text-[#FF5A5F] shrink-0">
                    {t.metric}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
