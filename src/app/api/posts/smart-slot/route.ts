import { NextResponse } from "next/server";
import { PostStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireDbUser } from "@/lib/auth";

// Peak engagement windows (hour, minute)
const PEAK_WINDOWS = [
  { hour: 9, minute: 15, label: "Morning B2B peak" },
  { hour: 13, minute: 0, label: "Midday feed surge" },
  { hour: 16, minute: 30, label: "Late-afternoon creator peak" },
  { hour: 19, minute: 0, label: "Evening discovery window" },
];

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export async function GET() {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const upcoming = await prisma.post.findMany({
      where: {
        userId: user.id,
        status: PostStatus.SCHEDULED,
        scheduledFor: { gte: now },
      },
      select: { scheduledFor: true },
    });

    const occupiedTimes = upcoming
      .map((p) => p.scheduledFor?.getTime())
      .filter((t): t is number => typeof t === "number");

    // Search the next 14 days for the earliest non-overlapping peak window
    for (let dayOffset = 0; dayOffset < 14; dayOffset++) {
      for (const win of PEAK_WINDOWS) {
        const candidate = new Date(now);
        candidate.setDate(candidate.getDate() + dayOffset);
        candidate.setHours(win.hour, win.minute, 0, 0);

        // Must be at least 30 minutes in the future
        if (candidate.getTime() < now.getTime() + 30 * 60 * 1000) {
          continue;
        }

        const conflicts = occupiedTimes.some(
          (t) => Math.abs(t - candidate.getTime()) < TWO_HOURS_MS
        );

        if (!conflicts) {
          const pad = (n: number) => String(n).padStart(2, "0");
          const date = `${candidate.getFullYear()}-${pad(candidate.getMonth() + 1)}-${pad(candidate.getDate())}`;
          const time = `${pad(candidate.getHours())}:${pad(candidate.getMinutes())}`;

          return NextResponse.json({
            scheduledFor: candidate.toISOString(),
            date,
            time,
            reason: win.label,
          });
        }
      }
    }

    const fallback = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    return NextResponse.json({
      scheduledFor: fallback.toISOString(),
      date: `${fallback.getFullYear()}-${pad(fallback.getMonth() + 1)}-${pad(fallback.getDate())}`,
      time: "09:15",
      reason: "Next available morning slot",
    });
  } catch (error) {
    console.error("[GET /api/posts/smart-slot] Error:", error);
    return NextResponse.json(
      { error: "Failed to calculate smart slot" },
      { status: 500 }
    );
  }
}
