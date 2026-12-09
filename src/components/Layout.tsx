"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon, PlusIcon, SparklesIcon } from "lucide-react";
import Sidebar from "@/components/Sidebar";

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Studio Overview",
    subtitle: "Track your active queue, streaks, and recent publishing events.",
  },
  "/accounts": {
    title: "Social Accounts",
    subtitle: "Manage OAuth connections and channel sync health.",
  },
  "/schedule": {
    title: "Post Scheduler",
    subtitle: "Draft, attach media, and queue posts into your peak windows.",
  },
  "/ai-composer": {
    title: "AI Composer",
    subtitle: "Turn rough ideas into voice-matched captions and visuals.",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const meta = pageMeta[pathname] ?? {
    title: "Scheduler Studio",
    subtitle: "Manage and automate your social presence.",
  };

  return (
    <div className="flex h-screen bg-[#FFF8F3] text-[#2D2A32]">
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#2D2A32]/35 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <Sidebar isOpen={isMobileMenuOpen} setIsOpen={setIsMobileMenuOpen} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-18 bg-[#FFFFFF]/90 backdrop-blur-md border-b border-[#F3EAE3] flex items-center justify-between px-4 sm:px-8 gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              className="md:hidden p-2 -ml-2 rounded-xl text-[#635E6B] hover:bg-[#FFF8F3] hover:text-[#2D2A32]"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <MenuIcon className="size-5" />
            </button>

            <div className="min-w-0">
              <h1 className="font-heading font-bold text-lg sm:text-xl text-[#2D2A32] truncate">
                {meta.title}
              </h1>
              <p className="text-xs text-[#635E6B] hidden sm:block truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/ai-composer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#FFF8F3] hover:bg-[#F3EAE3]/70 text-[#2D2A32] border border-[#EFE4DC] transition-colors"
            >
              <SparklesIcon className="size-3.5 text-[#FFB400]" />
              AI Draft
            </Link>
            <Link
              href="/schedule"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[#FF5A5F] hover:bg-[#E0484D] text-white shadow-[0_6px_18px_rgba(255,90,95,0.24)] transition-all hover:-translate-y-0.5"
            >
              <PlusIcon className="size-3.5" />
              New Post
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-5 sm:p-8 xl:p-10">
          <div className="max-w-6xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
