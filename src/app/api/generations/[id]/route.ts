import { NextResponse } from "next/server";
import { z } from "zod";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const paramsSchema = z.object({
  id: z.string().trim().min(1, "Generation ID is required."),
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
        { error: parsed.error.issues[0]?.message ?? "Invalid generation ID." },
        { status: 400 }
      );
    }

    const existing = await prisma.generation.findFirst({
      where: { id: parsed.data.id, userId: user.id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Generation not found." },
        { status: 404 }
      );
    }

    await prisma.generation.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({ deleted: true, id: existing.id });
  } catch (error) {
    console.error("[DELETE /api/generations/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to delete generation." },
      { status: 500 }
    );
  }
}
