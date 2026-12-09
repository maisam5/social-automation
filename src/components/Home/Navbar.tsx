"use client";

import { useState } from "react";
import Link from "next/link";
import { UserButton, useUser } from "@clerk/nextjs";
import { ArrowRightIcon, MenuIcon, XIcon } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "Workflow", href: "#how-it-works" },
  { label: "Stories", href: "#testimonials" },
  { label: "Pricing", href: "#pricing" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isSignedIn, isLoaded } = useUser();

  return (
    <header className="sticky top-0 z-50 bg-[#FFF8F3]/85 backdrop-blur-md border-b border-[#F3EAE3]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-18 flex items-center justify-between gap-4">
        <BrandLogo href="/" size="md" />

        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-[#635E6B]">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-[#2D2A32] transition-colors relative py-1 after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[2px] after:bg-[#FF5A5F] after:transition-all hover:after:w-full"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {isLoaded && isSignedIn ? (
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "size-9 ring-2 ring-[#EFE4DC]",
                },
              }}
            />
          ) : (
            <Link
              href="/login"
              className="text-sm font-semibold text-[#2D2A32] hover:text-[#FF5A5F] px-3 py-2 rounded-full transition-colors"
            >
              Sign In
            </Link>
          )}
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-bold bg-[#FF5A5F] hover:bg-[#E0484D] text-white px-5 py-2.5 rounded-full shadow-[0_8px_20px_rgba(255,90,95,0.24)] hover:shadow-[0_10px_24px_rgba(255,90,95,0.32)] transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF8F3]"
          >
            Open Studio
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-xl text-[#2D2A32] hover:bg-[#F3EAE3]/60 transition-colors"
        >
          {mobileOpen ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#F3EAE3] bg-[#FFF8F3] px-5 py-5 space-y-4">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-xl text-sm font-semibold text-[#2D2A32] hover:bg-[#FFFFFF] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-2.5 pt-3 border-t border-[#F3EAE3]">
            {isLoaded && isSignedIn ? (
              <div className="flex items-center justify-center py-1">
                <UserButton showName />
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center text-sm font-semibold text-[#2D2A32] bg-[#FFFFFF] border border-[#EFE4DC] px-4 py-2.5 rounded-full"
              >
                Sign In
              </Link>
            )}
            <Link
              href="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center gap-1.5 text-sm font-bold bg-[#FF5A5F] hover:bg-[#E0484D] text-white px-4 py-2.5 rounded-full"
            >
              Open Studio
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
