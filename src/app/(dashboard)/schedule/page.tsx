"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  CalendarIcon,
  ClockIcon,
  ImagePlusIcon,
  Loader2Icon,
  SendIcon,
  SparklesIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PLATFORMS } from "@/assets/assets";
import type { PlatformId } from "@/types/social";

interface QueuePostItem {
  id: string;
  content: string;
  platforms: PlatformId[];
  mediaUrl?: string | null;
  scheduledFor: string;
  status: "scheduled" | "published" | "failed";
  updatedAt: string;
}

function formatDisplayDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function getDefaultDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function SchedulerPage() {
  const [upcoming, setUpcoming] = useState<QueuePostItem[]>([]);
  const [published, setPublished] = useState<QueuePostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  const [content, setContent] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("10:00");
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlatformId[]>([
    "linkedin",
  ]);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const mediaPreviewUrl = useMemo(
    () => (mediaFile ? URL.createObjectURL(mediaFile) : null),
    [mediaFile]
  );

  const fetchQueues = useCallback(async () => {
    try {
      const [postsRes, scheduleRes] = await Promise.all([
        fetch("/api/posts", { cache: "no-store" }),
        fetch("/api/schedule", { cache: "no-store" }),
      ]);

      const upcomingItems: QueuePostItem[] = [];
      const publishedItems: QueuePostItem[] = [];

      if (postsRes.ok) {
        const data = (await postsRes.json()) as {
          upcomingQueue?: Array<{
            id: string;
            caption: string;
            platforms: PlatformId[];
            mediaUrl?: string | null;
            scheduledFor: string | null;
            status: string;
            updatedAt: string;
          }>;
          recentlyPublished?: Array<{
            id: string;
            caption: string;
            platforms: PlatformId[];
            mediaUrl?: string | null;
            scheduledFor: string | null;
            publishedAt?: string | null;
            status: string;
            updatedAt: string;
          }>;
        };

        for (const p of data.upcomingQueue ?? []) {
          upcomingItems.push({
            id: p.id,
            content: p.caption,
            platforms: p.platforms,
            mediaUrl: p.mediaUrl,
            scheduledFor: p.scheduledFor ?? p.updatedAt,
            status: "scheduled",
            updatedAt: p.updatedAt,
          });
        }

        for (const p of data.recentlyPublished ?? []) {
          publishedItems.push({
            id: p.id,
            content: p.caption,
            platforms: p.platforms,
            mediaUrl: p.mediaUrl,
            scheduledFor: p.scheduledFor ?? p.updatedAt,
            status: p.status.toLowerCase() === "failed" ? "failed" : "published",
            updatedAt: p.publishedAt ?? p.updatedAt,
          });
        }
      }

      if (scheduleRes.ok) {
        const schedData = (await scheduleRes.json()) as {
          scheduledPosts?: Array<{
            id: string;
            platforms: PlatformId[];
            scheduledAt: string;
            status: "scheduled" | "published" | "failed";
            createdAt: string;
            generation?: { content: string; mediaUrl?: string | null };
          }>;
        };

        for (const sp of schedData.scheduledPosts ?? []) {
          const item: QueuePostItem = {
            id: `sp-${sp.id}`,
            content: sp.generation?.content ?? "",
            platforms: sp.platforms,
            mediaUrl: sp.generation?.mediaUrl,
            scheduledFor: sp.scheduledAt,
            status: sp.status,
            updatedAt: sp.createdAt,
          };
          if (sp.status === "scheduled") {
            upcomingItems.push(item);
          } else {
            publishedItems.push(item);
          }
        }
      }

      upcomingItems.sort(
        (a, b) =>
          new Date(a.scheduledFor).getTime() -
          new Date(b.scheduledFor).getTime()
      );
      publishedItems.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );

      setUpcoming(upcomingItems);
      setPublished(publishedItems);
      setScheduledDate((prev) => prev || getDefaultDate());
    } catch {
      toast.error("Failed to load scheduled posts.");
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchQueues();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchQueues]);

  useEffect(() => {
    return () => {
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    };
  }, [mediaPreviewUrl]);

  const togglePlatform = (id: PlatformId) =>
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );

  const applySmartSlot = async () => {
    try {
      const res = await fetch("/api/posts/smart-slot", { cache: "no-store" });
      if (!res.ok) throw new Error("Could not calculate smart slot");
      const data = (await res.json()) as {
        date: string;
        time: string;
        reason?: string;
      };
      setScheduledDate(data.date);
      setScheduledTime(data.time);
      toast.success(data.reason ? `Smart slot applied: ${data.reason}` : "Smart slot applied.");
    } catch {
      toast.error("Unable to fetch smart slot.");
    }
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || selectedPlatforms.length === 0 || loading) return;

    setLoading(true);
    try {
      let mediaUrl: string | null = null;
      let mediaType: "IMAGE" | "VIDEO" | "NONE" = "NONE";

      if (mediaFile) {
        const formData = new FormData();
        formData.append("file", mediaFile);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const uploadJson = (await uploadRes.json().catch(() => ({}))) as {
          url?: string;
          mediaType?: "IMAGE" | "VIDEO";
          error?: string;
        };
        if (!uploadRes.ok || !uploadJson.url) {
          throw new Error(uploadJson.error ?? "Media upload failed.");
        }
        mediaUrl = uploadJson.url;
        mediaType = uploadJson.mediaType ?? "IMAGE";
      }

      const isoDate = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString();
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caption: content.trim(),
          platforms: selectedPlatforms,
          scheduledFor: isoDate,
          mediaUrl,
          mediaType,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to schedule post.");
      }

      setContent("");
      setMediaFile(null);
      toast.success("Post added to your upcoming queue.");
      await fetchQueues();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to schedule post."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteScheduled = async (post: QueuePostItem) => {
    setDeletingId(post.id);
    try {
      const isZernioScheduled = post.id.startsWith("sp-");
      const endpoint = isZernioScheduled
        ? `/api/schedule/${post.id.slice(3)}`
        : `/api/posts/${post.id}`;

      const res = await fetch(endpoint, { method: "DELETE" });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Failed to delete scheduled post.");
      }

      setUpcoming((prev) => prev.filter((item) => item.id !== post.id));
      toast.success("Scheduled post deleted.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete scheduled post."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Compose Panel (5 cols) */}
      <div className="lg:col-span-5 bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-heading font-bold text-lg text-[#2D2A32]">
            Compose Post
          </h2>
          <button
            type="button"
            onClick={applySmartSlot}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#FFB400]/15 text-[#8A5F00] hover:bg-[#FFB400]/25 transition-colors cursor-pointer"
          >
            <SparklesIcon className="size-3" />
            Smart Slot
          </button>
        </div>

        <form className="space-y-5" onSubmit={handleSchedule}>
          {/* Platforms */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#635E6B] mb-2.5">
              Target Channels
            </label>
            <div className="flex flex-wrap gap-2.5">
              {PLATFORMS.map((p) => {
                const active = selectedPlatforms.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePlatform(p.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? "bg-[#FF5A5F]/10 border-[#FF5A5F] text-[#FF5A5F]"
                        : "bg-[#FFF8F3]/60 border-[#EFE4DC] text-[#635E6B] hover:border-[#2D2A32]/30 hover:text-[#2D2A32]"
                    }`}
                  >
                    <p.icon className="size-3.5" />
                    {p.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#635E6B] mb-2">
              Caption
            </label>
            <textarea
              required
              rows={5}
              placeholder="Share a launch update, story, or insight..."
              className="w-full px-4 py-3.5 bg-[#FFF8F3]/60 border border-[#EFE4DC] rounded-xl text-[#2D2A32] text-sm placeholder-[#635E6B]/60 focus:outline-none focus:border-[#FF5A5F] focus:ring-2 focus:ring-[#FF5A5F]/15 transition-all resize-none"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <div className="flex items-center justify-between text-xs mt-1.5">
              <span className="text-[#635E6B]">
                {selectedPlatforms.length === 0
                  ? "Select at least one channel"
                  : `${selectedPlatforms.length} channel${
                      selectedPlatforms.length > 1 ? "s" : ""
                    } selected`}
              </span>
              <span
                className={`font-bold tabular-nums ${
                  content.length > 260 ? "text-[#FF5A5F]" : "text-[#635E6B]"
                }`}
              >
                {content.length} chars
              </span>
            </div>
          </div>

          {/* Media Upload */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#635E6B] mb-2">
              Media Attachment (Optional)
            </label>
            {mediaFile && mediaPreviewUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-[#EFE4DC] bg-[#FFF8F3]">
                {mediaFile.type.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={mediaPreviewUrl}
                    alt="Upload preview"
                    className="w-full h-40 object-cover"
                  />
                ) : (
                  <video
                    src={mediaPreviewUrl}
                    className="w-full h-40 object-cover"
                    controls
                  />
                )}
                <button
                  type="button"
                  aria-label="Remove media"
                  onClick={() => setMediaFile(null)}
                  className="absolute top-2.5 right-2.5 size-7 bg-[#2D2A32]/75 hover:bg-[#2D2A32] text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
                >
                  <XIcon className="size-3.5" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 py-7 px-4 border-2 border-dashed border-[#EFE4DC] rounded-xl cursor-pointer hover:border-[#FF5A5F]/60 hover:bg-[#FFF8F3]/60 transition-all group">
                <ImagePlusIcon className="size-5 text-[#635E6B] group-hover:text-[#FF5A5F] transition-colors" />
                <span className="text-xs font-bold text-[#635E6B] group-hover:text-[#2D2A32] transition-colors">
                  Click to attach an image or short video
                </span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  className="hidden"
                  onChange={(e) =>
                    e.target.files?.[0] && setMediaFile(e.target.files[0])
                  }
                />
              </label>
            )}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#635E6B] mb-2">
                Date
              </label>
              <div className="relative">
                <CalendarIcon className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#635E6B] pointer-events-none" />
                <input
                  type="date"
                  required
                  className="w-full pl-10 pr-3 py-2.5 bg-[#FFF8F3]/60 border border-[#EFE4DC] rounded-xl text-[#2D2A32] text-sm focus:outline-none focus:border-[#FF5A5F]"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#635E6B] mb-2">
                Time
              </label>
              <div className="relative">
                <ClockIcon className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#635E6B] pointer-events-none" />
                <input
                  type="time"
                  required
                  className="w-full pl-10 pr-3 py-2.5 bg-[#FFF8F3]/60 border border-[#EFE4DC] rounded-xl text-[#2D2A32] text-sm focus:outline-none focus:border-[#FF5A5F]"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || selectedPlatforms.length === 0}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#FF5A5F] hover:bg-[#E0484D] disabled:opacity-50 transition-all text-white font-bold text-sm rounded-full shadow-[0_8px_24px_rgba(255,90,95,0.24)] cursor-pointer"
          >
            {loading ? (
              <>
                <span className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Adding to Queue...
              </>
            ) : (
              <>
                Schedule Post
                <ArrowRightIcon className="size-4" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Right Queue Panels (7 cols) */}
      <div className="lg:col-span-7 flex flex-col gap-6 min-w-0">
        {/* Upcoming */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] overflow-hidden">
          <div className="flex items-center gap-2.5 px-6 py-4 border-b border-[#F3EAE3] bg-[#FFF8F3]/40">
            <CalendarDaysIcon className="size-4 text-[#FFB400]" />
            <h3 className="font-heading font-bold text-base text-[#2D2A32]">
              Upcoming Queue
            </h3>
            <span className="ml-auto text-xs font-bold bg-[#FFB400]/20 text-[#8A5F00] px-2.5 py-0.5 rounded-full">
              {upcoming.length}
            </span>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[#F3EAE3]">
            {loadingPosts ? (
              <div className="py-12 text-center text-[#635E6B] text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2Icon className="size-4 animate-spin text-[#FF5A5F]" />
                Loading upcoming queue...
              </div>
            ) : upcoming.length === 0 ? (
              <div className="py-12 text-center text-[#635E6B] text-sm">
                No posts scheduled yet. Compose your first post on the left.
              </div>
            ) : (
              upcoming.map((post) => (
                <div
                  key={post.id}
                  className="px-6 py-4 hover:bg-[#FFF8F3]/50 transition-colors flex gap-4 items-start"
                >
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex gap-1.5 items-center">
                        {post.platforms.map((pl) => {
                          const meta = PLATFORMS.find((p) => p.id === pl);
                          return meta ? (
                            <span
                              key={pl}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF8F3] border border-[#EFE4DC] text-[11px] font-bold text-[#2D2A32]"
                            >
                              <meta.icon className="size-3" />
                              {meta.shortName}
                            </span>
                          ) : null;
                        })}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#635E6B]">
                          {formatDisplayDate(post.scheduledFor)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteScheduled(post)}
                          disabled={deletingId === post.id}
                          aria-label="Delete scheduled post"
                          title="Delete scheduled post"
                          className="p-1.5 rounded-lg text-[#635E6B]/70 hover:text-[#FF5A5F] hover:bg-[#FF5A5F]/10 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          {deletingId === post.id ? (
                            <Loader2Icon className="size-3.5 animate-spin" />
                          ) : (
                            <Trash2Icon className="size-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-[#2D2A32] leading-relaxed whitespace-pre-line line-clamp-3">
                      {post.content}
                    </p>
                  </div>

                  {post.mediaUrl && (
                    <div className="relative size-16 rounded-xl overflow-hidden border border-[#EFE4DC] shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.mediaUrl}
                        alt="Post attachment"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Published */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#EFE4DC] shadow-[0_8px_30px_rgb(45,42,50,0.04)] overflow-hidden">
          <div className="flex items-center gap-2.5 px-6 py-4 border-b border-[#F3EAE3] bg-[#FFF8F3]/40">
            <SendIcon className="size-4 text-[#FF5A5F]" />
            <h3 className="font-heading font-bold text-base text-[#2D2A32]">
              Recently Published
            </h3>
            <span className="ml-auto text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
              {published.length}
            </span>
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[#F3EAE3]">
            {loadingPosts ? (
              <div className="py-12 text-center text-[#635E6B] text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2Icon className="size-4 animate-spin text-[#FF5A5F]" />
                Loading published posts...
              </div>
            ) : published.length === 0 ? (
              <div className="py-12 text-center text-[#635E6B] text-sm">
                No published posts yet.
              </div>
            ) : (
              published.map((post) => (
                <div
                  key={post.id}
                  className="px-6 py-4 hover:bg-[#FFF8F3]/50 transition-colors space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-1.5 items-center">
                      {post.platforms.map((pl) => {
                        const meta = PLATFORMS.find((p) => p.id === pl);
                        return meta ? (
                          <span
                            key={pl}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FFF8F3] border border-[#EFE4DC] text-[11px] font-bold text-[#2D2A32]"
                          >
                            <meta.icon className="size-3" />
                            {meta.shortName}
                          </span>
                        ) : null;
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#635E6B]">
                        {formatDisplayDate(post.updatedAt)}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                          post.status === "failed"
                            ? "bg-[#FF5A5F]/10 text-[#FF5A5F] border-[#FF5A5F]/30"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                        }`}
                      >
                        {post.status === "failed" ? "Failed" : "Published"}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-[#2D2A32] leading-relaxed line-clamp-2">
                    {post.content}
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
