import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDbUser } from "@/lib/auth";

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
    const existing = await prisma.socialAccount.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Social account not found" },
        { status: 404 }
      );
    }

    await prisma.socialAccount.delete({
      where: { id: existing.id },
    });

    return NextResponse.json({ deleted: true, id: existing.id });
  } catch (error) {
    console.error("[DELETE /api/accounts/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to disconnect social account" },
      { status: 500 }
    );
  }
}
