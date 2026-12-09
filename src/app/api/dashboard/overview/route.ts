import { NextResponse } from "next/server";
import { AccountStatus, PostStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireDbUser } from "@/lib/auth";
import { formatCompactNumber, toUiPlatformId } from "@/lib/platforms";

export async function GET() {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [
      scheduledCount,
      scheduledThisWeek,
      publishedAgg,
      connectedChannelsCount,
      recentActivity,
      nextInQueue,
    ] = await Promise.all([
      prisma.post.count({
        where: { userId: user.id, status: PostStatus.SCHEDULED },
      }),
      prisma.post.count({
        where: {
          userId: user.id,
          status: PostStatus.SCHEDULED,
          createdAt: { gte: sevenDaysAgo },
        },
      }),
      prisma.post.aggregate({
        where: { userId: user.id, status: PostStatus.PUBLISHED },
        _count: { id: true },
        _sum: { reachCount: true },
      }),
      prisma.socialAccount.count({
        where: { userId: user.id, status: AccountStatus.CONNECTED },
      }),
      prisma.activityLog.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.post.findMany({
        where: { userId: user.id, status: PostStatus.SCHEDULED },
        orderBy: { scheduledFor: "asc" },
        take: 3,
      }),
    ]);

    const publishedCount = publishedAgg._count.id;
    const totalReachCount = publishedAgg._sum.reachCount ?? 0;

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name ?? "Creator",
        email: user.email,
        plan: user.plan,
        aiCreditsUsed: user.aiCreditsUsed,
        aiCreditsLimit: user.aiCreditsLimit,
      },
      metrics: {
        scheduledCount,
        scheduledThisWeek,
        publishedCount,
        totalReachCount,
        totalReachFormatted: formatCompactNumber(totalReachCount),
        connectedChannelsCount,
        totalSupportedChannels: 4,
        publishingStreak: user.publishingStreak,
      },
      recentActivity: recentActivity.map((item) => ({
        id: item.id,
        type: item.type,
        message: item.message,
        platform: item.platform ? toUiPlatformId(item.platform) : null,
        createdAt: item.createdAt.toISOString(),
      })),
      nextInQueue: nextInQueue.map((post) => ({
        id: post.id,
        caption: post.caption,
        platforms: post.targetPlatforms.map(toUiPlatformId),
        scheduledFor: post.scheduledFor?.toISOString() ?? post.createdAt.toISOString(),
        mediaUrl: post.mediaUrl,
        mediaType: post.mediaType,
      })),
    });
  } catch (error) {
    console.error("[GET /api/dashboard/overview] Error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard overview" },
      { status: 500 }
    );
  }
}
