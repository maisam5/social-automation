import { NextResponse } from "next/server";
import { ActivityType, PostStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { decryptToken } from "@/lib/crypto";
import { dispatchToPlatform } from "@/lib/publishers";

function isAuthorizedCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // Allow local development testing when CRON_SECRET is unset
    return process.env.NODE_ENV !== "production";
  }

  const authHeader = req.headers.get("authorization");
  if (authHeader === `Bearer ${secret}`) return true;

  const url = new URL(req.url);
  if (url.searchParams.get("secret") === secret) return true;

  return false;
}

async function runCronPublish(req: Request) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const duePosts = await prisma.post.findMany({
    where: {
      status: PostStatus.SCHEDULED,
      scheduledFor: { lte: now },
    },
    include: {
      user: true,
      targets: {
        include: { socialAccount: true },
      },
    },
    take: 25,
  });

  let published = 0;
  let failed = 0;
  const results: { postId: string; status: string; error?: string }[] = [];

  for (const post of duePosts) {
    let postReach = 0;
    const errors: string[] = [];

    for (const platform of post.targetPlatforms) {
      const target = post.targets.find(
        (t) => t.socialAccount.platform === platform
      );

      let decryptedToken: string | null = null;
      if (target?.socialAccount.accessToken) {
        try {
          decryptedToken = decryptToken(target.socialAccount.accessToken);
        } catch {
          decryptedToken = null;
        }
      }

      const dispatch = await dispatchToPlatform(platform, {
        postId: post.id,
        caption: post.caption,
        mediaUrl: post.mediaUrl,
        mediaType: post.mediaType,
        handle: target?.socialAccount.handle ?? "studio",
        accessToken: decryptedToken,
      });

      if (dispatch.success) {
        postReach += dispatch.estimatedReach ?? 1200;
        if (target) {
          await prisma.postTarget.update({
            where: { id: target.id },
            data: {
              externalPostId: dispatch.externalPostId ?? null,
              publishedAt: now,
              errorMessage: null,
            },
          });
        }
      } else {
        const errMsg = dispatch.error ?? `Failed on ${platform}`;
        errors.push(errMsg);
        if (target) {
          await prisma.postTarget.update({
            where: { id: target.id },
            data: { errorMessage: errMsg },
          });
        }
      }
    }

    const didSucceed = errors.length === 0;
    await prisma.post.update({
      where: { id: post.id },
      data: {
        status: didSucceed ? PostStatus.PUBLISHED : PostStatus.FAILED,
        publishedAt: didSucceed ? now : null,
        reachCount: didSucceed ? postReach : 0,
        errorMessage: didSucceed ? null : errors.join("; "),
      },
    });

    if (didSucceed) {
      published++;

      // Update user publishing streak
      const lastPub = post.user.lastPublishedAt;
      const isSameDay =
        lastPub &&
        lastPub.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);
      const nextStreak = isSameDay
        ? Math.max(1, post.user.publishingStreak)
        : post.user.publishingStreak + 1;

      await prisma.user.update({
        where: { id: post.userId },
        data: {
          publishingStreak: nextStreak,
          lastPublishedAt: now,
        },
      });

      await prisma.activityLog.create({
        data: {
          userId: post.userId,
          type: ActivityType.PUBLISHED,
          platform: post.targetPlatforms[0] ?? null,
          message: `Published scheduled post to ${post.targetPlatforms.join(", ")}`,
        },
      });

      results.push({ postId: post.id, status: "PUBLISHED" });
    } else {
      failed++;
      await prisma.activityLog.create({
        data: {
          userId: post.userId,
          type: ActivityType.FAILED,
          platform: post.targetPlatforms[0] ?? null,
          message: `Failed to publish post: ${errors[0]}`,
        },
      });
      results.push({
        postId: post.id,
        status: "FAILED",
        error: errors.join("; "),
      });
    }
  }

  return NextResponse.json({
    processed: duePosts.length,
    published,
    failed,
    results,
  });
}

export async function GET(req: Request) {
  return runCronPublish(req);
}

export async function POST(req: Request) {
  return runCronPublish(req);
}
