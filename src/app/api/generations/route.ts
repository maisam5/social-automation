import { NextResponse } from "next/server";
import { z } from "zod";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().trim().min(1).optional(),
});

export async function GET(req: Request) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const parsed = querySchema.safeParse({
      limit: searchParams.get("limit") ?? undefined,
      cursor: searchParams.get("cursor") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid query parameters." },
        { status: 400 }
      );
    }

    const { limit, cursor } = parsed.data;

    // If a cursor is provided, verify it belongs to this user
    if (cursor) {
      const cursorRecord = await prisma.generation.findFirst({
        where: { id: cursor, userId: user.id },
        select: { id: true },
      });
      if (!cursorRecord) {
        return NextResponse.json(
          { error: "Invalid cursor." },
          { status: 400 }
        );
      }
    }

    const rows = await prisma.generation.findMany({
      where: { userId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1]?.id ?? null : null;

    return NextResponse.json({
      generations: items.map((g) => ({
        id: g.id,
        _id: g.id,
        userId: g.userId,
        user: g.userId,
        prompt: g.prompt,
        content: g.content,
        tone: g.tone,
        mediaUrl: g.mediaUrl,
        mediaType: g.mediaUrl ? "image" : undefined,
        createdAt: g.createdAt.toISOString(),
        updatedAt: g.updatedAt.toISOString(),
      })),
      nextCursor,
    });
  } catch (error) {
    console.error("[GET /api/generations] Error:", error);
    return NextResponse.json(
      { error: "Failed to load generations." },
      { status: 500 }
    );
  }
}
