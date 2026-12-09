import { NextResponse } from "next/server";
import { z } from "zod";
import { ZernioApiError } from "@zernio/node";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getZernioClient, mapZernioError } from "@/lib/zernio";

const paramsSchema = z.object({
  id: z.string().trim().min(1, "Account ID is required."),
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
        { error: parsed.error.issues[0]?.message ?? "Invalid account ID." },
        { status: 400 }
      );
    }

    // Allow lookup by either our DB id or zernioAccountId, always scoped to userId
    const account = await prisma.socialAccount.findFirst({
      where: {
        userId: user.id,
        OR: [{ id: parsed.data.id }, { zernioAccountId: parsed.data.id }],
      },
    });

    if (!account) {
      return NextResponse.json(
        { error: "Social account not found." },
        { status: 404 }
      );
    }

    if (account.zernioAccountId && process.env.ZERNIO_API_KEY) {
      try {
        const zernio = getZernioClient();
        await zernio.accounts.deleteAccount({
          path: { accountId: account.zernioAccountId },
        });
      } catch (error) {
        // If Zernio already removed the account (404), still clean up locally
        if (!(error instanceof ZernioApiError && error.statusCode === 404)) {
          const mapped = mapZernioError(error);
          return NextResponse.json(
            { error: `Failed to disconnect account in Zernio: ${mapped.message}` },
            { status: mapped.status }
          );
        }
      }
    }

    await prisma.socialAccount.delete({
      where: { id: account.id },
    });

    return NextResponse.json({ disconnected: true, id: account.id });
  } catch (error) {
    console.error("[DELETE /api/social/accounts/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to disconnect social account." },
      { status: 500 }
    );
  }
}
