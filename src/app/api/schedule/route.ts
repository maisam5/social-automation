import { NextResponse } from "next/server";
import { z } from "zod";
import {
  AccountStatus,
  ActivityType,
  ScheduledPostStatus,
} from "@prisma/client";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getZernioClient,
  mapZernioError,
  toZernioPlatform,
} from "@/lib/zernio";
import { toPrismaPlatform } from "@/lib/platforms";
import { localDateTimeToUtc } from "@/lib/timezone";

const scheduleSchema = z.object({
  generationId: z.string().trim().min(1, "Generation ID is required."),
  platforms: z
    .array(z.enum(["twitter", "linkedin", "instagram", "facebook"]))
    .min(1, "Select at least one platform.")
    .transform((arr) => Array.from(new Set(arr))),
  scheduledDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "scheduledDate must be YYYY-MM-DD.")
    .optional(),
  scheduledTime: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "scheduledTime must be HH:mm.")
    .optional(),
  timezone: z.string().trim().min(1).default("UTC"),
  publishNow: z.boolean().optional().default(false),
});

export async function GET() {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const posts = await prisma.scheduledPost.findMany({
      where: { userId: user.id },
      include: {
        generation: {
          select: {
            id: true,
            prompt: true,
            content: true,
            tone: true,
            mediaUrl: true,
          },
        },
      },
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({
      scheduledPosts: posts.map((p) => ({
        id: p.id,
        userId: p.userId,
        generationId: p.generationId,
        platforms: p.platforms,
        accountIds: p.accountIds,
        scheduledAt: p.scheduledAt.toISOString(),
        status: p.status.toLowerCase(),
        zernioPostId: p.zernioPostId,
        errorMessage: p.errorMessage,
        createdAt: p.createdAt.toISOString(),
        generation: p.generation,
      })),
    });
  } catch (error) {
    console.error("[GET /api/schedule] Error:", error);
    return NextResponse.json(
      { error: "Failed to load scheduled posts." },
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

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = scheduleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid schedule payload." },
        { status: 400 }
      );
    }

    const {
      generationId,
      platforms,
      scheduledDate,
      scheduledTime,
      timezone,
      publishNow,
    } = parsed.data;

    let scheduledAtUtc: Date;
    if (publishNow) {
      scheduledAtUtc = new Date();
    } else {
      if (!scheduledDate || !scheduledTime) {
        return NextResponse.json(
          { error: "scheduledDate and scheduledTime are required." },
          { status: 400 }
        );
      }

      try {
        scheduledAtUtc = localDateTimeToUtc(
          scheduledDate,
          scheduledTime,
          timezone
        );
      } catch (tzError) {
        return NextResponse.json(
          {
            error:
              tzError instanceof Error
                ? tzError.message
                : "Invalid date, time, or timezone.",
          },
          { status: 400 }
        );
      }

      if (scheduledAtUtc.getTime() <= Date.now()) {
        return NextResponse.json(
          { error: "Scheduled date and time must be in the future." },
          { status: 400 }
        );
      }
    }

    // 1. Verify the user owns the generation
    const generation = await prisma.generation.findFirst({
      where: { id: generationId, userId: user.id },
    });

    if (!generation) {
      return NextResponse.json(
        { error: "Draft generation not found." },
        { status: 404 }
      );
    }

    // 2. Verify connected social accounts for every chosen platform
    const prismaPlatforms = platforms
      .map((p) => toPrismaPlatform(p))
      .filter((p): p is NonNullable<typeof p> => p !== null);

    const connectedAccounts = await prisma.socialAccount.findMany({
      where: {
        userId: user.id,
        status: AccountStatus.CONNECTED,
        platform: { in: prismaPlatforms },
      },
    });

    const accountByPlatform = new Map(
      connectedAccounts.map((acc) => [acc.platform, acc])
    );

    const missingPlatforms: string[] = [];
    const targetPlatforms: Array<{ platform: string; accountId: string }> = [];
    const accountIds: string[] = [];

    for (const uiPlatform of platforms) {
      const prismaPlat = toPrismaPlatform(uiPlatform);
      const zernioPlat = toZernioPlatform(uiPlatform);
      const acc = prismaPlat ? accountByPlatform.get(prismaPlat) : undefined;

      if (!acc || !zernioPlat) {
        missingPlatforms.push(uiPlatform);
        continue;
      }

      if (!acc.zernioAccountId) {
        return NextResponse.json(
          {
            error: `Your ${uiPlatform} account is not linked to Zernio. Please reconnect it first.`,
          },
          { status: 400 }
        );
      }

      targetPlatforms.push({
        platform: zernioPlat,
        accountId: acc.zernioAccountId,
      });
      accountIds.push(acc.zernioAccountId);
    }

    if (missingPlatforms.length > 0) {
      return NextResponse.json(
        {
          error: `Connect your ${missingPlatforms.join(", ")} account(s) before scheduling.`,
        },
        { status: 400 }
      );
    }

    // 3. Call Zernio to schedule or publish immediately
    const zernio = getZernioClient();
    const mediaItems =
      generation.mediaUrl && /^https?:\/\//i.test(generation.mediaUrl)
        ? [{ type: "image" as const, url: generation.mediaUrl }]
        : undefined;

    const createRes = await zernio.posts.createPost({
      body: {
        content: generation.content,
        ...(mediaItems ? { mediaItems } : {}),
        platforms: targetPlatforms,
        ...(publishNow
          ? { publishNow: true }
          : {
              scheduledFor: scheduledAtUtc.toISOString(),
              timezone: "UTC",
            }),
      },
    });

    const createdPostObj = createRes.data as
      | { post?: { _id?: string; id?: string; status?: string } }
      | undefined;
    const zernioPostId =
      createdPostObj?.post?._id ?? createdPostObj?.post?.id ?? null;

    const initialStatus = publishNow
      ? ScheduledPostStatus.PUBLISHED
      : ScheduledPostStatus.SCHEDULED;

    // 4. Persist to scheduled_posts
    const scheduledPost = await prisma.scheduledPost.create({
      data: {
        userId: user.id,
        generationId: generation.id,
        platforms,
        accountIds,
        scheduledAt: scheduledAtUtc,
        status: initialStatus,
        zernioPostId,
      },
    });

    await prisma.activityLog
      .create({
        data: {
          userId: user.id,
          type: publishNow ? ActivityType.PUBLISHED : ActivityType.SCHEDULED,
          message: publishNow
            ? `Published AI draft to ${platforms.join(", ")}`
            : `Scheduled AI draft to ${platforms.join(", ")} for ${scheduledAtUtc.toISOString()}`,
        },
      })
      .catch(() => {});

    return NextResponse.json(
      {
        scheduledPost: {
          id: scheduledPost.id,
          userId: scheduledPost.userId,
          generationId: scheduledPost.generationId,
          platforms: scheduledPost.platforms,
          accountIds: scheduledPost.accountIds,
          scheduledAt: scheduledPost.scheduledAt.toISOString(),
          status: scheduledPost.status.toLowerCase(),
          zernioPostId: scheduledPost.zernioPostId,
          errorMessage: scheduledPost.errorMessage,
          createdAt: scheduledPost.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    const mapped = mapZernioError(error);
    console.error("[POST /api/schedule] Error:", error);
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status }
    );
  }
}
