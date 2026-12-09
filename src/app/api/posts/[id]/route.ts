import { NextResponse } from "next/server";
import { z } from "zod";
import { SocialPlatform } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireDbUser } from "@/lib/auth";
import { toPrismaPlatform, toUiPlatformId } from "@/lib/platforms";

const updatePostSchema = z.object({
  caption: z.string().trim().min(1).max(5000).optional(),
  scheduledFor: z.string().datetime().optional(),
  platforms: z.array(z.string()).min(1).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.post.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = updatePostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const prismaPlatforms = parsed.data.platforms
      ?.map(toPrismaPlatform)
      .filter((p): p is SocialPlatform => p !== null);

    const updated = await prisma.post.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.caption !== undefined
          ? { caption: parsed.data.caption }
          : {}),
        ...(parsed.data.scheduledFor !== undefined
          ? { scheduledFor: new Date(parsed.data.scheduledFor) }
          : {}),
        ...(prismaPlatforms && prismaPlatforms.length > 0
          ? { targetPlatforms: prismaPlatforms }
          : {}),
      },
    });

    return NextResponse.json({
      post: {
        id: updated.id,
        caption: updated.caption,
        mediaUrl: updated.mediaUrl,
        mediaType: updated.mediaType,
        platforms: updated.targetPlatforms.map(toUiPlatformId),
        status: updated.status,
        scheduledFor: updated.scheduledFor?.toISOString() ?? null,
        publishedAt: updated.publishedAt?.toISOString() ?? null,
        reachCount: updated.reachCount,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("[PATCH /api/posts/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to update post" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.post.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    await prisma.post.delete({ where: { id: existing.id } });
    return NextResponse.json({ deleted: true, id: existing.id });
  } catch (error) {
    console.error("[DELETE /api/posts/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete post" },
      { status: 500 }
    );
  }
}
