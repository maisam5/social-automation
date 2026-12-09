"use client";

import {
  CheckCircle2Icon,
  ExternalLinkIcon,
  Loader2Icon,
  XIcon,
} from "lucide-react";
import { PLATFORMS } from "@/assets/assets";
import type { PlatformId } from "@/types/social";

interface PlatformPickerModalProps {
  connectedIds: PlatformId[];
  connecting: PlatformId | null;
  onClose: () => void;
  onConnect: (platformId: PlatformId) => void;
}

export default function PlatformpickerModal({
  connectedIds,
  connecting,
  onClose,
  onConnect,
}: PlatformPickerModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A32]/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="platform-picker-title"
    >
      <div className="bg-[#FFFFFF] rounded-2xl shadow-[0_24px_60px_rgba(45,42,50,0.18)] w-full max-w-md border border-[#EFE4DC] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F3EAE3] bg-[#FFF8F3]/60">
          <div>
            <h3
              id="platform-picker-title"
              className="font-heading font-bold text-base text-[#2D2A32]"
            >
              Connect a Channel
            </h3>
            <p className="text-xs text-[#635E6B] mt-0.5">
              Authorize OAuth publishing access in one click.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#F3EAE3]/70 text-[#635E6B] hover:text-[#2D2A32] transition-colors cursor-pointer"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Platform List */}
        <div className="p-6 flex flex-col gap-3">
          {PLATFORMS.map((p) => {
            const isConnected = connectedIds.includes(p.id);
            const isConnecting = connecting === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onConnect(p.id)}
                disabled={isConnected || connecting !== null}
                className={`flex items-center gap-3.5 p-3.5 rounded-xl border transition-all w-full text-left ${
                  isConnected
                    ? "bg-[#FFF8F3] border-[#EFE4DC] opacity-75 cursor-not-allowed"
                    : isConnecting
                    ? "bg-[#FF5A5F]/8 border-[#FF5A5F]/40 cursor-wait"
                    : "bg-[#FFFFFF] border-[#EFE4DC] hover:border-[#FF5A5F]/50 hover:bg-[#FFF8F3]/60 cursor-pointer"
                }`}
              >
                <div
                  className={`size-10 rounded-xl flex items-center justify-center shrink-0 border border-[#EFE4DC] ${p.accentBg} ${p.accentText}`}
                >
                  <p.icon className="size-4.5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#2D2A32]">
                    {p.name}
                  </div>
                  <div className="text-xs text-[#635E6B] truncate">
                    {isConnected ? "Already connected" : p.description}
                  </div>
                </div>

                {isConnected && (
                  <CheckCircle2Icon className="size-4.5 text-emerald-600 shrink-0" />
                )}
                {isConnecting && (
                  <Loader2Icon className="size-4.5 text-[#FF5A5F] animate-spin shrink-0" />
                )}
                {!isConnected && !isConnecting && (
                  <ExternalLinkIcon className="size-4 text-[#635E6B] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
