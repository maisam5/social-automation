import { NextResponse } from "next/server";
import { z } from "zod";
import { ScheduledPostStatus } from "@prisma/client";
import { ZernioApiError } from "@zernio/node";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getZernioClient, mapZernioError } from "@/lib/zernio";

const paramsSchema = z.object({
  id: z.string().trim().min(1, "Scheduled post ID is required."),
});

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawParams = await context.params;
    const parsed = paramsSchema.safeParse(rawParams);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid post ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.scheduledPost.findFirst({
      where: { id: parsed.data.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Scheduled post not found." },
        { status: 404 }
      );
    }

    if (
      existing.zernioPostId &&
      existing.status === ScheduledPostStatus.SCHEDULED &&
      process.env.ZERNIO_API_KEY
    ) {
      try {
        const zernio = getZernioClient();
        await zernio.posts.deletePost({
          path: { postId: existing.zernioPostId },
        });
      } catch (error) {
        // If Zernio already deleted/published the post (404), continue cleaning up locally
        if (!(error instanceof ZernioApiError && error.statusCode === 404)) {
          const mapped = mapZernioError(error);
          return NextResponse.json(
            {
              error: `Failed to cancel post in Zernio: ${mapped.message}`,
            },
            { status: mapped.status }
          );
        }
      }
    }

    await prisma.scheduledPost.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({ cancelled: true, id: existing.id });
  } catch (error) {
    console.error("[DELETE /api/schedule/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to cancel scheduled post." },
      { status: 500 }
    );
  }
}
