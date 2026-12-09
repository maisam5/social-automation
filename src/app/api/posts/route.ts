import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ActivityType,
  MediaType,
  PostStatus,
  SocialPlatform,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireDbUser } from "@/lib/auth";
import { checkMonthlyScheduleLimit } from "@/lib/limits";
import { toPrismaPlatform, toUiPlatformId } from "@/lib/platforms";

const createPostSchema = z.object({
  caption: z.string().trim().min(1, "Caption is required").max(5000),
  platforms: z
    .array(z.string())
    .min(1, "Select at least one target channel"),
  scheduledFor: z.string().datetime({ message: "Valid ISO date is required" }),
  mediaUrl: z.string().nullable().optional(),
  mediaType: z.enum(["IMAGE", "VIDEO", "NONE"]).optional().default("NONE"),
});

function serializePost(post: {
  id: string;
  caption: string;
  mediaUrl: string | null;
  mediaType: MediaType;
  targetPlatforms: SocialPlatform[];
  status: PostStatus;
  scheduledFor: Date | null;
  publishedAt: Date | null;
  reachCount: number;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: post.id,
    caption: post.caption,
    mediaUrl: post.mediaUrl,
    mediaType: post.mediaType,
    platforms: post.targetPlatforms.map(toUiPlatformId),
    status: post.status,
    scheduledFor: post.scheduledFor?.toISOString() ?? null,
    publishedAt: post.publishedAt?.toISOString() ?? null,
    reachCount: post.reachCount,
    errorMessage: post.errorMessage,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  };
}

export async function GET() {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [upcoming, published] = await Promise.all([
      prisma.post.findMany({
        where: { userId: user.id, status: PostStatus.SCHEDULED },
        orderBy: { scheduledFor: "asc" },
      }),
      prisma.post.findMany({
        where: {
          userId: user.id,
          status: { in: [PostStatus.PUBLISHED, PostStatus.FAILED] },
        },
        orderBy: { publishedAt: "desc" },
        take: 25,
      }),
    ]);

    return NextResponse.json({
      upcomingQueue: upcoming.map(serializePost),
      recentlyPublished: published.map(serializePost),
    });
  } catch (error) {
    console.error("[GET /api/posts] Error:", error);
    return NextResponse.json(
      { error: "Failed to load posts" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = createPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid post payload" },
        { status: 400 }
      );
    }

    const { caption, platforms, scheduledFor, mediaUrl, mediaType } = parsed.data;
    const prismaPlatforms = platforms
      .map(toPrismaPlatform)
      .filter((p): p is SocialPlatform => p !== null);

    if (prismaPlatforms.length === 0) {
      return NextResponse.json(
        { error: "No valid platforms selected" },
        { status: 400 }
      );
    }

    // Enforce X 280-char limit when X is selected
    if (prismaPlatforms.includes(SocialPlatform.X) && caption.length > 280) {
      return NextResponse.json(
        { error: "X / Twitter posts must be 280 characters or fewer." },
        { status: 400 }
      );
    }

    // Enforce STARTER monthly schedule limit (15 posts/month)
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyCount = await prisma.post.count({
      where: {
        userId: user.id,
        createdAt: { gte: startOfMonth },
      },
    });

    const limitCheck = checkMonthlyScheduleLimit(user.plan, monthlyCount);
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: limitCheck.reason, code: "PLAN_LIMIT_REACHED" },
        { status: 403 }
      );
    }

    // Link matching connected SocialAccounts
    const connectedAccounts = await prisma.socialAccount.findMany({
      where: {
        userId: user.id,
        platform: { in: prismaPlatforms },
      },
    });

    const scheduledDate = new Date(scheduledFor);

    const post = await prisma.post.create({
      data: {
        userId: user.id,
        caption,
        mediaUrl: mediaUrl ?? null,
        mediaType: mediaUrl ? (mediaType as MediaType) : MediaType.NONE,
        targetPlatforms: prismaPlatforms,
        status: PostStatus.SCHEDULED,
        scheduledFor: scheduledDate,
        targets: {
          create: connectedAccounts.map((acc) => ({
            socialAccountId: acc.id,
          })),
        },
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        type: ActivityType.SCHEDULED,
        platform: prismaPlatforms[0],
        message: `Scheduled post to ${prismaPlatforms.join(", ")} for ${scheduledDate.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`,
      },
    });

    return NextResponse.json({ post: serializePost(post) }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/posts] Error:", error);
    return NextResponse.json(
      { error: "Failed to schedule post" },
      { status: 500 }
    );
  }
}
