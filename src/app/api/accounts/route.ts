import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireDbUser } from "@/lib/auth";
import { getPlanLimits } from "@/lib/limits";
import { formatCompactNumber, toUiPlatformId } from "@/lib/platforms";

export async function GET() {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const accounts = await prisma.socialAccount.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    const limits = getPlanLimits(user.plan);

    return NextResponse.json({
      plan: user.plan,
      maxConnectedAccounts: limits.maxConnectedAccounts,
      accounts: accounts.map((acc) => ({
        _id: acc.id,
        zernioAccountId: acc.id,
        handle: acc.handle,
        displayName: acc.displayName,
        platform: toUiPlatformId(acc.platform),
        followers: formatCompactNumber(acc.followersCount),
        followersCount: acc.followersCount,
        status: acc.status === "CONNECTED" ? "connected" : "disconnected",
        createdAt: acc.createdAt.toISOString(),
        updatedAt: acc.updatedAt.toISOString(),
        user: acc.userId,
      })),
    });
  } catch (error) {
    console.error("[GET /api/accounts] Error:", error);
    return NextResponse.json(
      { error: "Failed to load social accounts" },
      { status: 500 }
    );
  }
}
