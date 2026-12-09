"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ActivityIcon,
  AlertCircleIcon,
  ArrowRightIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  ClockIcon,
  FlameIcon,
  SendIcon,
  Share2Icon,
  SparklesIcon,
  TrendingUpIcon,
} from "lucide-react";
import { PLATFORMS } from "@/assets/assets";
import type { PlatformId } from "@/types/social";

interface OverviewResponse {
  user: {
    id: string;
    name: string;
    email: string;
    plan: string;
    aiCreditsUsed: number;
    aiCreditsLimit: number;
  };
  metrics: {
    scheduledCount: number;
    scheduledThisWeek: number;
    publishedCount: number;
    totalReachCount: number;
    totalReachFormatted: string;
    connectedChannelsCount: number;
    totalSupportedChannels: number;
    publishingStreak: number;
  };
  recentActivity: {
    id: string;
    type: "PUBLISHED" | "SCHEDULED" | "ACCOUNT_CONNECTED" | "AI_DRAFT_CREATED" | "FAILED";
    message: string;
    platform: PlatformId | null;
    createdAt: string;
  }[];
  nextInQueue: {
    id: string;
    caption: string;
    platforms: PlatformId[];
    scheduledFor: string;
    mediaUrl: string | null;
    mediaType: string;
  }[];
}

function formatShortDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function DashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      try {
        const res = await fetch("/api/dashboard/overview", {
          cache: "no-store",
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? "Failed to load dashboard overview");
        }
        const json: OverviewResponse = await res.json();
        if (active) setData(json);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-16 w-72 rounded-2xl bg-[#EFE4DC]/60" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-[#FFFFFF] border border-[#EFE4DC]"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-2xl bg-[#FFFFFF] border border-[#EFE4DC]" />
          <div className="lg:col-span-5 h-80 rounded-2xl bg-[#FFFFFF] border border-[#EFE4DC]" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-[#FFFFFF] border border-[#EFE4DC] rounded-2xl p-8 flex items-center gap-3 text-sm text-[#2D2A32]">
        <AlertCircleIcon className="size-5 text-[#FF5A5F] shrink-0" />
        <span>{error ?? "Unable to load studio overview."}</span>
      </div>
    );
  }

  const firstName = data.user.name.split(" ")[0] || "Creator";
  const { metrics, recentActivity, nextInQueue } = data;

  const statCards = [
    {
      label: "Scheduled Posts",
      value: metrics.scheduledCount,
      icon: ClockIcon,
      trend: `+${metrics.scheduledThisWeek} this week`,
      accent: "bg-[#FF5A5F]/10 text-[#FF5A5F]",
    },
    {
      label: "Published Posts",
      value: metrics.publishedCount,
      icon: CheckCircle2Icon,
      trend: `${metrics.totalReachFormatted} reach`,
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Connected Channels",
      value: `${metrics.connectedChannelsCount}/${metrics.totalSupportedChannels}`,
      icon: Share2Icon,
      trend:
        metrics.connectedChannelsCount > 0 ? "Synced" : "Connect a channel",
      accent: "bg-[#F3EAE3] text-[#2D2A32]",
    },
    {
      label: "Publishing Streak",
      value: `${metrics.publishingStreak}d`,
      icon: FlameIcon,
      trend: "Active streak",
      accent: "bg-[#FFB400]/20 text-[#8A5F00]",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF5A5F] mb-1">
            <SparklesIcon className="size-3.5 text-[#FFB400]" />
            Studio Pulse
          </span>
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#2D2A32]">
            Welcome back, {firstName}
          </h2>
          <p className="text-sm text-[#635E6B] mt-1">
            {metrics.scheduledCount > 0
              ? `Your queue is healthy — ${metrics.scheduledCount} post${
                  metrics.scheduledCount === 1 ? "" : "s"
                } lined up for peak windows.`
              : "Your queue is clear — draft a post or generate ideas with AI Composer."}
          </p>
        </div>

        <Link
          href="/ai-composer"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold bg-[#FFFFFF] hover:bg-[#FF5A5F] text-[#2D2A32] hover:text-white border border-[#EFE4DC] hover:border-[#FF5A5F] shadow-[0_8px_30px_rgb(45,42,50,0.04)] transition-all self-start sm:self-auto"
        >
          Draft with AI
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="bg-[#FFFFFF] border border-[#EFE4DC] rounded-2xl p-6 shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <div
                className={`size-10 rounded-xl flex items-center justify-center ${card.accent}`}
              >
                <card.icon className="size-5" />
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-[#FFF8F3] text-[#635E6B] border border-[#EFE4DC]">
                <TrendingUpIcon className="size-3 text-[#FFB400]" />
                {card.trend}
              </span>
            </div>
            <div className="font-heading font-extrabold text-3xl text-[#2D2A32] tabular-nums">
              {card.value}
            </div>
            <p className="text-xs font-semibold text-[#635E6B] mt-1">
              {card.label}
            </p>
          </div>
        ))}
      </div>

      {/* Asymmetric Main Grid: Activity Ledger (7 cols) + Upcoming Queue (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Activity Card */}
        <div className="lg:col-span-7 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#F3EAE3] bg-[#FFF8F3]/40">
            <div className="flex items-center gap-2">
              <ActivityIcon className="size-4 text-[#FF5A5F]" />
              <h3 className="font-heading font-bold text-base text-[#2D2A32]">
                Recent Activity
              </h3>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FFF8F3] text-[#635E6B] border border-[#EFE4DC]">
              {recentActivity.length} events
            </span>
          </div>

          {recentActivity.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="size-12 bg-[#FFF8F3] rounded-xl border border-[#EFE4DC] flex items-center justify-center mb-3 text-[#635E6B]">
                <ActivityIcon className="size-5" />
              </div>
              <p className="text-sm font-bold text-[#2D2A32]">No activity yet</p>
              <p className="text-xs text-[#635E6B] mt-1">
                Connect channels and schedule posts to see live events here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F3EAE3]">
              {recentActivity.map((activity) => {
                const badgeStyles =
                  activity.type === "PUBLISHED"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                    : activity.type === "SCHEDULED"
                    ? "bg-[#FFB400]/15 text-[#8A5F00] border-[#FFB400]/30"
                    : activity.type === "AI_DRAFT_CREATED"
                    ? "bg-[#FF5A5F]/10 text-[#FF5A5F] border-[#FF5A5F]/20"
                    : activity.type === "FAILED"
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-[#FFF8F3] text-[#2D2A32] border-[#EFE4DC]";

                const badgeLabel =
                  activity.type === "PUBLISHED"
                    ? "Published"
                    : activity.type === "SCHEDULED"
                    ? "Scheduled"
                    : activity.type === "AI_DRAFT_CREATED"
                    ? "AI Studio"
                    : activity.type === "FAILED"
                    ? "Failed"
                    : "Account";

                return (
                  <div
                    key={activity.id}
                    className="flex items-start gap-4 px-6 py-4 hover:bg-[#FFF8F3]/50 transition-colors"
                  >
                    <div className="size-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 bg-[#FFF8F3] border border-[#EFE4DC] text-[#FF5A5F]">
                      <SendIcon className="size-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badgeStyles}`}
                        >
                          {badgeLabel}
                        </span>
                        <span className="text-xs text-[#635E6B] shrink-0">
                          {formatShortDate(activity.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-[#2D2A32] leading-relaxed">
                        {activity.message}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Queue Preview */}
        <div className="lg:col-span-5 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#F3EAE3] bg-[#FFF8F3]/40">
            <div className="flex items-center gap-2">
              <CalendarClockIcon className="size-4 text-[#FFB400]" />
              <h3 className="font-heading font-bold text-base text-[#2D2A32]">
                Next in Queue
              </h3>
            </div>
            <Link
              href="/schedule"
              className="text-xs font-bold text-[#FF5A5F] hover:text-[#E0484D]"
            >
              Manage all
            </Link>
          </div>

          <div className="p-5 space-y-3.5">
            {nextInQueue.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#635E6B]">
                No upcoming posts scheduled yet.
              </div>
            ) : (
              nextInQueue.map((post) => (
                <div
                  key={post.id}
                  className="p-4 rounded-xl bg-[#FFF8F3]/60 border border-[#EFE4DC] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {post.platforms.map((pl) => {
                        const meta = PLATFORMS.find((p) => p.id === pl);
                        return meta ? (
                          <span
                            key={pl}
                            className="size-6 rounded-lg bg-[#FFFFFF] border border-[#EFE4DC] flex items-center justify-center text-[#2D2A32]"
                          >
                            <meta.icon className="size-3" />
                          </span>
                        ) : null;
                      })}
                    </div>
                    <span className="text-[11px] font-bold text-[#8A5F00] bg-[#FFB400]/15 px-2.5 py-0.5 rounded-full">
                      {formatShortDate(post.scheduledFor)}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#2D2A32] line-clamp-2 leading-relaxed">
                    {post.caption}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
