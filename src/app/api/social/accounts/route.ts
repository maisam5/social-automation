import { NextResponse } from "next/server";
import { AccountStatus } from "@prisma/client";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getZernioClient, mapZernioError } from "@/lib/zernio";
import { toPrismaPlatform, toUiPlatformId } from "@/lib/platforms";

export async function GET(req: Request) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const shouldSync = searchParams.get("sync") === "true";

    if (shouldSync && process.env.ZERNIO_API_KEY) {
      const profile = await prisma.zernioProfile.findUnique({
        where: { userId: user.id },
      });

      if (profile) {
        try {
          const zernio = getZernioClient();
          const res = await zernio.accounts.listAccounts({
            query: { profileId: profile.zernioProfileId },
          });

          const remoteAccounts = (res.data?.accounts ?? []) as Array<{
            _id?: string;
            platform?: string;
            username?: string;
            displayName?: string;
            profilePicture?: string;
            avatarUrl?: string;
            followersCount?: number;
          }>;

          for (const acc of remoteAccounts) {
            if (!acc._id || !acc.platform) continue;
            const prismaPlatform = toPrismaPlatform(acc.platform);
            if (!prismaPlatform) continue;

            const username = acc.username || acc.displayName || acc.platform;
            const displayName = acc.displayName || username;
            const avatarUrl = acc.profilePicture ?? acc.avatarUrl ?? null;

            await prisma.socialAccount.upsert({
              where: {
                userId_platform: {
                  userId: user.id,
                  platform: prismaPlatform,
                },
              },
              update: {
                zernioAccountId: acc._id,
                handle: username,
                displayName,
                avatarUrl,
                followersCount: acc.followersCount ?? 0,
                status: AccountStatus.CONNECTED,
              },
              create: {
                userId: user.id,
                platform: prismaPlatform,
                zernioAccountId: acc._id,
                handle: username,
                displayName,
                avatarUrl,
                followersCount: acc.followersCount ?? 0,
                status: AccountStatus.CONNECTED,
              },
            });
          }
        } catch (syncError) {
          console.warn(
            "[GET /api/social/accounts] Zernio sync failed, returning local cache:",
            mapZernioError(syncError).message
          );
        }
      }
    }

    const accounts = await prisma.socialAccount.findMany({
      where: {
        userId: user.id,
        status: AccountStatus.CONNECTED,
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({
      accounts: accounts.map((acc) => ({
        id: acc.id,
        _id: acc.id,
        userId: acc.userId,
        platform: toUiPlatformId(acc.platform),
        zernioAccountId: acc.zernioAccountId ?? acc.id,
        username: acc.handle,
        displayName: acc.displayName,
        avatarUrl: acc.avatarUrl,
        status: "connected" as const,
        createdAt: acc.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("[GET /api/social/accounts] Error:", error);
    return NextResponse.json(
      { error: "Failed to list connected social accounts." },
      { status: 500 }
    );
  }
}
