"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowRightIcon,
  CalendarIcon,
  ClockIcon,
  HistoryIcon,
  Link2Icon,
  Loader2Icon,
  SendIcon,
  TimerIcon,
  Wand2Icon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PLATFORMS } from "@/assets/assets";
import type { AIGeneration, PlatformId, ToneOption } from "@/types/social";

const TONES: ToneOption[] = [
  "Professional",
  "Conversational",
  "Witty",
  "Minimalist",
  "Storyteller",
];

interface ConnectedAccountItem {
  id: string;
  platform: PlatformId;
  zernioAccountId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function getDefaultScheduleDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yyyy = tomorrow.getFullYear();
  const mm = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const dd = String(tomorrow.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function AIComposerPage() {
  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState<ToneOption>("Conversational");
  const [generateImage, setGenerateImage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingGenerations, setLoadingGenerations] = useState(true);
  const [generations, setGenerations] = useState<AIGeneration[]>([]);

  // Connected social accounts
  const [connectedAccounts, setConnectedAccounts] = useState<
    ConnectedAccountItem[]
  >([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  // Scheduling modal state
  const [activeScheduler, setActiveScheduler] = useState<AIGeneration | null>(
    null
  );
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>([]);
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("10:00");
  const [scheduling, setScheduling] = useState(false);
  const [publishingNow, setPublishingNow] = useState(false);

  const connectedPlatformSet = useMemo(
    () => new Set<PlatformId>(connectedAccounts.map((acc) => acc.platform)),
    [connectedAccounts]
  );

  const connectedPlatforms = useMemo(
    () => PLATFORMS.filter((p) => connectedPlatformSet.has(p.id)),
    [connectedPlatformSet]
  );

  const unconnectedPlatforms = useMemo(
    () => PLATFORMS.filter((p) => !connectedPlatformSet.has(p.id)),
    [connectedPlatformSet]
  );

  const fetchGenerations = useCallback(async () => {
    try {
      const res = await fetch("/api/generations?limit=20", {
        cache: "no-store",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(data.error || "Failed to load drafts.");
      }
      const data = (await res.json()) as { generations?: AIGeneration[] };
      setGenerations(data.generations ?? []);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load saved drafts."
      );
    } finally {
      setLoadingGenerations(false);
    }
  }, []);

  const fetchConnectedAccounts = useCallback(async () => {
    try {
      const res = await fetch("/api/social/accounts", { cache: "no-store" });
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as { accounts?: ConnectedAccountItem[] };
      const accounts = data.accounts ?? [];
      setConnectedAccounts(accounts);
      setSelectedPlatforms((prev) => {
        const valid = prev.filter((id) =>
          accounts.some((acc) => acc.platform === id)
        );
        if (valid.length > 0) return valid;
        return accounts[0] ? [accounts[0].platform] : [];
      });
    } catch {
      // Non-fatal on initial load
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchGenerations();
      void fetchConnectedAccounts();
    }, 0);

    // Surface OAuth callback status if redirected back from Zernio
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const connected = params.get("socialConnected");
      const socialError = params.get("socialError");
      if (connected) {
        toast.success(`Connected your ${connected} account.`);
        params.delete("socialConnected");
        const nextUrl = `${window.location.pathname}${
          params.toString() ? `?${params.toString()}` : ""
        }`;
        window.history.replaceState({}, "", nextUrl);
      } else if (socialError) {
        toast.error(socialError);
        params.delete("socialError");
        const nextUrl = `${window.location.pathname}${
          params.toString() ? `?${params.toString()}` : ""
        }`;
        window.history.replaceState({}, "", nextUrl);
      }
    }

    return () => window.clearTimeout(timer);
  }, [fetchGenerations, fetchConnectedAccounts]);

  const handleGenerate = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          tone,
          generateImage,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        generation?: AIGeneration;
        error?: string;
        imageError?: string | null;
      };

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate draft.");
      }

      setPrompt("");
      if (generateImage && !data.generation?.mediaUrl) {
        toast.warning(
          `Text draft saved, but the image failed. ${data.imageError ?? ""}`.trim()
        );
      } else {
        toast.success(
          generateImage
            ? "AI draft with image crafted and saved."
            : "AI draft crafted and saved."
        );
      }
      await fetchGenerations();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate draft."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSchedule = async () => {
    if (
      !activeScheduler ||
      selectedPlatforms.length === 0 ||
      scheduling ||
      publishingNow
    ) {
      return;
    }

    setScheduling(true);
    try {
      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generationId: activeScheduler._id,
          platforms: selectedPlatforms,
          scheduledDate,
          scheduledTime,
          timezone,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Failed to schedule post.");
      }

      toast.success("Draft scheduled to your upcoming queue.");
      setActiveScheduler(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to schedule post."
      );
    } finally {
      setScheduling(false);
    }
  };

  const handlePublishNow = async () => {
    if (
      !activeScheduler ||
      selectedPlatforms.length === 0 ||
      scheduling ||
      publishingNow
    ) {
      return;
    }

    setPublishingNow(true);
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          generationId: activeScheduler._id,
          platforms: selectedPlatforms,
          publishNow: true,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Failed to publish post.");
      }

      toast.success("Post published directly to your selected channels!");
      setActiveScheduler(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to publish post."
      );
    } finally {
      setPublishingNow(false);
    }
  };

  const openScheduler = (gen: AIGeneration) => {
    setScheduledDate((prev) => prev || getDefaultScheduleDate());
    setActiveScheduler(gen);
    setSelectedPlatforms((prev) => {
      const stillConnected = prev.filter((id) => connectedPlatformSet.has(id));
      if (stillConnected.length > 0) return stillConnected;
      return connectedPlatforms[0] ? [connectedPlatforms[0].id] : [];
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-16">
      {/* Editorial Prompt Studio */}
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#EFE4DC] shadow-[0_12px_36px_rgb(45,42,50,0.05)] p-7 sm:p-10 space-y-6">
        <div className="space-y-2 text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF8F3] border border-[#EFE4DC] text-[11px] font-bold uppercase tracking-wider text-[#FF5A5F]">
            AI Content Studio
          </span>
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#2D2A32]">
            What should we craft today?
          </h2>
          <p className="text-sm text-[#635E6B]">
            Drop a rough idea, launch note, or takeaway — we&apos;ll shape it into
            ready-to-schedule copy.
          </p>
        </div>

        <div className="relative">
          <textarea
            className="w-full px-5 py-5 pb-16 bg-[#FFF8F3]/60 border border-[#EFE4DC] rounded-2xl text-[#2D2A32] text-sm sm:text-base placeholder-[#635E6B]/60 focus:outline-none focus:border-[#FF5A5F] focus:ring-2 focus:ring-[#FF5A5F]/15 transition-all resize-none h-40"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />

          <div className="absolute bottom-3.5 left-3.5 right-3.5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setGenerateImage((prev) => !prev)}
              className="inline-flex items-center gap-2.5 bg-[#FFFFFF] border border-[#EFE4DC] py-1.5 px-3 rounded-full text-xs font-bold text-[#2D2A32] cursor-pointer"
            >
              <span>AI Visual</span>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                  generateImage ? "bg-[#FF5A5F]" : "bg-[#EFE4DC]"
                }`}
              >
                <span
                  className={`pointer-events-none size-4 translate-y-0.5 rounded-full bg-white shadow-xs transition-transform ${
                    generateImage ? "translate-x-4.5" : "translate-x-0.5"
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading || !prompt.trim()}
              className="bg-[#FF5A5F] hover:bg-[#E0484D] disabled:opacity-50 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 px-5 py-2.5 rounded-full shadow-[0_8px_20px_rgba(255,90,95,0.24)] transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  <span>Crafting Draft...</span>
                </>
              ) : (
                <>
                  <span>Generate Draft</span>
                  <ArrowRightIcon className="size-4" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Tone Selector */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {TONES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTone(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                tone === t
                  ? "bg-[#2D2A32] border-[#2D2A32] text-white"
                  : "bg-[#FFF8F3] border-[#EFE4DC] text-[#635E6B] hover:border-[#FF5A5F]/50 hover:text-[#2D2A32]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Recent Generations */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HistoryIcon className="size-4 text-[#FF5A5F]" />
            <h3 className="font-heading font-bold text-xl text-[#2D2A32]">
              Recent Drafts
            </h3>
          </div>
          <span className="text-xs font-bold text-[#635E6B] bg-[#FFFFFF] border border-[#EFE4DC] px-3 py-1 rounded-full">
            {generations.length} saved
          </span>
        </div>

        {loadingGenerations ? (
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] py-16 text-center space-y-2">
            <Loader2Icon className="size-6 animate-spin text-[#FF5A5F] mx-auto" />
            <p className="text-xs font-semibold text-[#635E6B]">
              Loading your saved drafts...
            </p>
          </div>
        ) : generations.length === 0 ? (
          <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] py-16 text-center space-y-2">
            <div className="size-12 bg-[#FFF8F3] rounded-2xl border border-[#EFE4DC] flex items-center justify-center mx-auto text-[#FF5A5F]">
              <Wand2Icon className="size-5" />
            </div>
            <p className="text-sm font-bold text-[#2D2A32]">No drafts yet</p>
            <p className="text-xs text-[#635E6B]">
              Enter a prompt above to generate your first voice-matched post.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {generations.map((gen) => (
              <div
                key={gen._id}
                className="group bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] hover:shadow-[0_14px_36px_rgb(45,42,50,0.08)] hover:-translate-y-0.5 transition-all p-6 flex flex-col gap-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#635E6B]">
                    {formatDate(gen.createdAt)}
                  </span>
                  <span className="text-[11px] font-bold text-[#8A5F00] bg-[#FFB400]/15 border border-[#FFB400]/30 px-2.5 py-0.5 rounded-full">
                    {gen.tone}
                  </span>
                </div>

                <p className="text-sm text-[#2D2A32] line-clamp-4 leading-relaxed flex-1 whitespace-pre-line">
                  {gen.content}
                </p>

                {gen.mediaUrl && (
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#EFE4DC] bg-[#FFF8F3]">
                    {typeof gen.mediaUrl === "string" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={gen.mediaUrl}
                        alt={gen.prompt}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <Image
                        src={gen.mediaUrl}
                        alt={gen.prompt}
                        fill
                        sizes="(max-width: 768px) 100vw, 480px"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openScheduler(gen)}
                    className="flex-1 py-2.5 rounded-full text-xs font-bold bg-[#FFF8F3] hover:bg-[#2D2A32] text-[#2D2A32] hover:text-white border border-[#EFE4DC] hover:border-[#2D2A32] transition-all cursor-pointer"
                  >
                    Schedule Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => openScheduler(gen)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full text-xs font-bold bg-[#FF5A5F] hover:bg-[#E0484D] text-white transition-all cursor-pointer"
                  >
                    <SendIcon className="size-3.5" />
                    Direct Post
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Schedule Modal */}
      {activeScheduler && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2D2A32]/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FFFFFF] rounded-2xl shadow-[0_24px_60px_rgba(45,42,50,0.18)] w-full max-w-2xl border border-[#EFE4DC] overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#F3EAE3] bg-[#FFF8F3]/60">
              <h3 className="font-heading font-bold text-base text-[#2D2A32]">
                Schedule AI Draft
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveScheduler(null)}
                className="p-2 rounded-full hover:bg-[#F3EAE3]/70 text-[#635E6B] hover:text-[#2D2A32] transition-colors cursor-pointer"
              >
                <XIcon className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="bg-[#FFF8F3] rounded-xl p-4 border border-[#EFE4DC]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#635E6B] mb-1">
                  Prompt
                </div>
                <p className="text-sm text-[#2D2A32]">{activeScheduler.prompt}</p>
              </div>

              <div className="bg-[#FFF8F3]/50 rounded-xl p-5 border border-[#EFE4DC] space-y-4">
                <p className="text-sm text-[#2D2A32] leading-relaxed whitespace-pre-wrap">
                  {activeScheduler.content}
                </p>
                {activeScheduler.mediaUrl && (
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#EFE4DC]">
                    {typeof activeScheduler.mediaUrl === "string" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activeScheduler.mediaUrl}
                        alt="Draft media preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Image
                        src={activeScheduler.mediaUrl}
                        alt="Draft media preview"
                        fill
                        sizes="600px"
                        className="object-cover"
                      />
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 bg-[#FFF8F3]/50 border-t border-[#F3EAE3] space-y-5">
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#635E6B]">
                  Select Channels
                </label>

                {loadingAccounts ? (
                  <div className="flex items-center gap-2 text-xs text-[#635E6B]">
                    <Loader2Icon className="size-3.5 animate-spin" />
                    Checking connected accounts...
                  </div>
                ) : connectedPlatforms.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {connectedPlatforms.map((p) => {
                      const active = selectedPlatforms.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setSelectedPlatforms((prev) =>
                              prev.includes(p.id)
                                ? prev.filter((x) => x !== p.id)
                                : [...prev, p.id]
                            )
                          }
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? "bg-[#FF5A5F] border-[#FF5A5F] text-white"
                              : "bg-[#FFFFFF] border-[#EFE4DC] text-[#635E6B] hover:border-[#2D2A32]/30"
                          }`}
                        >
                          <p.icon className="size-3.5" />
                          {p.shortName}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#635E6B]">
                    No social accounts connected yet. Connect a channel below to
                    schedule this draft.
                  </p>
                )}

                {unconnectedPlatforms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] font-semibold text-[#635E6B]">
                      Connect account:
                    </span>
                    {unconnectedPlatforms.map((p) => (
                      <a
                        key={p.id}
                        href={`/api/social/connect/${p.id}?returnTo=/ai-composer`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-[#EFE4DC] bg-[#FFFFFF] hover:border-[#FF5A5F] text-[11px] font-bold text-[#635E6B] hover:text-[#FF5A5F] transition-colors"
                      >
                        <p.icon className="size-3" />
                        <span>{p.shortName}</span>
                        <Link2Icon className="size-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <CalendarIcon className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#635E6B] pointer-events-none" />
                  <input
                    type="date"
                    className="w-full pl-10 pr-3 py-2.5 bg-[#FFFFFF] border border-[#EFE4DC] rounded-xl text-[#2D2A32] text-sm focus:outline-none focus:border-[#FF5A5F]"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                  />
                </div>
                <div className="relative">
                  <ClockIcon className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#635E6B] pointer-events-none" />
                  <input
                    type="time"
                    className="w-full pl-10 pr-3 py-2.5 bg-[#FFFFFF] border border-[#EFE4DC] rounded-xl text-[#2D2A32] text-sm focus:outline-none focus:border-[#FF5A5F]"
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handlePublishNow}
                  disabled={
                    publishingNow ||
                    scheduling ||
                    selectedPlatforms.length === 0
                  }
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-[#2D2A32] hover:bg-[#3F3B46] disabled:opacity-50 text-white font-bold text-sm transition-all cursor-pointer"
                >
                  {publishingNow ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <SendIcon className="size-4" />
                  )}
                  {publishingNow ? "Publishing..." : "Direct Post Now"}
                </button>

                <button
                  type="button"
                  onClick={handleSchedule}
                  disabled={
                    scheduling ||
                    publishingNow ||
                    selectedPlatforms.length === 0
                  }
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-[#FF5A5F] hover:bg-[#E0484D] disabled:opacity-50 text-white font-bold text-sm shadow-[0_8px_24px_rgba(255,90,95,0.24)] transition-all cursor-pointer"
                >
                  {scheduling ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <TimerIcon className="size-4" />
                  )}
                  {scheduling ? "Scheduling..." : "Confirm Schedule"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
