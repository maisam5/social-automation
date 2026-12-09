"use client";

import {
  AlertCircleIcon,
  CheckCircle2Icon,
  PlusIcon,
  UnplugIcon,
  UsersIcon,
} from "lucide-react";
import { PLATFORMS } from "@/assets/assets";
import type { SocialAccount } from "@/types/social";

interface AccountsListProps {
  accounts: SocialAccount[];
  onDisconnect: (accountId: string) => void;
  onOpenConnect?: () => void;
}

export default function AccountsList({
  accounts,
  onDisconnect,
  onOpenConnect,
}: AccountsListProps) {
  const handleDisconnect = (accountId: string, handle: string) => {
    const confirmed = window.confirm(
      `Disconnect ${handle}? Scheduled posts for this account will pause until reconnected.`
    );
    if (!confirmed) return;
    onDisconnect(accountId);
  };

  if (accounts.length === 0) {
    return (
      <div className="bg-[#FFFFFF] rounded-2xl border-2 border-dashed border-[#EFE4DC] flex flex-col items-center justify-center py-20 px-6 text-center">
        <div className="size-14 bg-[#FFF8F3] rounded-2xl flex items-center justify-center mb-4 border border-[#EFE4DC] text-[#FF5A5F]">
          <PlusIcon className="size-6" />
        </div>
        <h3 className="font-heading font-bold text-lg text-[#2D2A32]">
          No channels connected yet
        </h3>
        <p className="text-sm text-[#635E6B] mt-1.5 max-w-sm leading-relaxed">
          Connect your first social profile to start queuing posts and tracking
          your publishing streak.
        </p>
        {onOpenConnect && (
          <button
            type="button"
            onClick={onOpenConnect}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold bg-[#FF5A5F] hover:bg-[#E0484D] text-white shadow-[0_8px_20px_rgba(255,90,95,0.24)] transition-all cursor-pointer"
          >
            <PlusIcon className="size-4" />
            Connect First Account
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {accounts.map((account) => {
        const meta = PLATFORMS.find((p) => p.id === account.platform);
        if (!meta) return null;

        return (
          <div
            key={account._id}
            className="group bg-[#FFFFFF] border border-[#EFE4DC] rounded-2xl p-6 shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`size-12 rounded-xl flex items-center justify-center shrink-0 border border-[#EFE4DC] ${meta.accentBg} ${meta.accentText}`}
                >
                  <meta.icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-heading font-bold text-base text-[#2D2A32] truncate">
                    {account.handle}
                  </div>
                  <div className="text-xs font-semibold text-[#635E6B] mt-0.5">
                    {meta.name}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleDisconnect(account._id, account.handle)}
                title="Disconnect account"
                className="p-2 rounded-xl text-[#635E6B]/60 hover:bg-[#FF5A5F]/10 hover:text-[#FF5A5F] transition-colors cursor-pointer"
              >
                <UnplugIcon className="size-4" />
              </button>
            </div>

            <div className="pt-4 border-t border-[#F3EAE3] flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#635E6B]">
                <UsersIcon className="size-3.5 text-[#FFB400]" />
                <span className="text-[#2D2A32] font-bold">
                  {account.followers}
                </span>{" "}
                followers
              </div>

              {account.status === "connected" ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  <CheckCircle2Icon className="size-3.5" />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FFB400]/15 text-[#8A5F00] border border-[#FFB400]/30">
                  <AlertCircleIcon className="size-3.5" />
                  Reconnect
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
