"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import {
  CalendarDaysIcon,
  FlameIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  UsersIcon,
  Wand2Icon,
  XIcon,
} from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (val: boolean) => void;
}

const navItems = [
  { name: "Dashboard", icon: LayoutDashboardIcon, path: "/dashboard" },
  { name: "Accounts", icon: UsersIcon, path: "/accounts" },
  { name: "Scheduler", icon: CalendarDaysIcon, path: "/schedule" },
  { name: "AI Composer", icon: Wand2Icon, path: "/ai-composer" },
];

export default function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user: clerkUser, isSignedIn } = useUser();
  const { signOut } = useClerk();

  const displayName =
    clerkUser?.fullName ||
    clerkUser?.firstName ||
    clerkUser?.username ||
    "William Carter";
  const displayEmail =
    clerkUser?.primaryEmailAddress?.emailAddress || "william@studiosolaris.co";
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    setIsOpen(false);
    if (isSignedIn) {
      await signOut({ redirectUrl: "/" });
    } else {
      router.push("/");
    }
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-68 bg-[#FFFFFF] border-r border-[#F3EAE3] flex flex-col h-full transform transition-transform duration-200 ease-out md:relative md:translate-x-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Logo & Mobile Close */}
      <div className="px-6 h-18 flex items-center justify-between border-b border-[#F3EAE3]">
        <BrandLogo href="/" size="sm" showTag />
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setIsOpen(false)}
          className="md:hidden p-1.5 rounded-lg text-[#635E6B] hover:bg-[#FFF8F3] hover:text-[#2D2A32]"
        >
          <XIcon className="size-4" />
        </button>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-6">
        <div>
          <div className="px-3 mb-2.5 text-[11px] font-bold uppercase tracking-widest text-[#635E6B]">
            Workspace
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const isActive =
                pathname === item.path ||
                (item.path !== "/dashboard" && pathname.startsWith(item.path));

              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all border ${
                    isActive
                      ? "bg-[#FF5A5F]/10 text-[#FF5A5F] border-[#FF5A5F]/20 shadow-[0_4px_14px_rgba(255,90,95,0.08)]"
                      : "text-[#635E6B] hover:bg-[#FFF8F3] hover:text-[#2D2A32] border-transparent"
                  }`}
                >
                  <item.icon className="size-4.5 shrink-0" />
                  <span>{item.name}</span>
                  {isActive && (
                    <span className="ml-auto w-1.5 h-5 rounded-full bg-[#FF5A5F]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Warm Streak Callout Card */}
        <div className="mt-auto p-4 rounded-2xl bg-[#FFF8F3] border border-[#EFE4DC] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2D2A32]">
              <FlameIcon className="size-4 text-[#FFB400]" />
              Publishing Streak
            </span>
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#FFB400]/20 text-[#8A5F00]">
              14 days
            </span>
          </div>
          <p className="text-xs text-[#635E6B] leading-relaxed">
            3 posts queued for this week. Keep the rhythm alive!
          </p>
          <div className="h-1.5 w-full rounded-full bg-[#EFE4DC] overflow-hidden">
            <div className="h-full w-4/5 rounded-full bg-[#FFB400]" />
          </div>
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="p-4 border-t border-[#F3EAE3] bg-[#FFF8F3]/40">
        <div className="flex items-center gap-3 p-2 rounded-xl">
          <div className="size-9 rounded-full bg-[#FF5A5F] text-white flex items-center justify-center font-heading font-bold text-xs shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-bold text-[#2D2A32] truncate">
              {displayName}
            </div>
            <div className="text-xs text-[#635E6B] truncate">
              {displayEmail}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex items-center gap-2 px-3 py-2 w-full rounded-xl text-xs font-bold text-[#635E6B] hover:bg-[#FF5A5F]/10 hover:text-[#FF5A5F] transition-colors cursor-pointer"
        >
          <LogOutIcon className="size-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
