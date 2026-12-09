import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";

const footerLinks = {
  Product: [
    { label: "Features", href: "#features" },
    { label: "Workflow", href: "#how-it-works" },
    { label: "Pricing", href: "#pricing" },
    { label: "Studio Demo", href: "/dashboard" },
  ],
  Workspace: [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Social Accounts", href: "/accounts" },
    { label: "Post Scheduler", href: "/schedule" },
    { label: "AI Composer", href: "/ai-composer" },
  ],
  Company: [
    { label: "Creator Stories", href: "#testimonials" },
    { label: "Sign In", href: "/login" },
    { label: "Privacy Policy", href: "#pricing" },
    { label: "Terms of Service", href: "#pricing" },
  ],
};

export default function Footer() {
  return (
    <footer className="bg-[#FFFFFF] border-t border-[#F3EAE3]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10 mb-14">
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo href="/" size="md" />
            <p className="text-sm text-[#635E6B] leading-relaxed max-w-xs">
              The sunlit AI social publishing studio built for creators and
              teams who value consistency, craft, and calm workflows.
            </p>
          </div>

          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <div className="font-heading text-xs font-bold uppercase tracking-widest mb-4 text-[#2D2A32]">
                {category}
              </div>
              <ul className="space-y-2.5">
                {links.map((item) => (
                  <li key={item.label}>
                    {item.href.startsWith("/") ? (
                      <Link
                        href={item.href}
                        className="text-sm text-[#635E6B] hover:text-[#FF5A5F] transition-colors"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <a
                        href={item.href}
                        className="text-sm text-[#635E6B] hover:text-[#FF5A5F] transition-colors"
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-[#F3EAE3] text-xs text-[#635E6B]">
          <p>© 2026 Scheduler Studio. Crafted for modern creators.</p>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-[#2D2A32] transition-colors">
              Sign In
            </Link>
            <Link href="/dashboard" className="hover:text-[#2D2A32] transition-colors">
              Open Studio
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
