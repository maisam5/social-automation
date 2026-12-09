import { NextResponse } from "next/server";
import { AccountStatus, ActivityType } from "@prisma/client";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getZernioClient } from "@/lib/zernio";
import { toPrismaPlatform } from "@/lib/platforms";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const returnToRaw = url.searchParams.get("returnTo") ?? "/ai-composer";
  const returnTo =
    returnToRaw.startsWith("/") && !returnToRaw.startsWith("//")
      ? returnToRaw
      : "/ai-composer";

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ?? url.origin
  ).replace(/\/+$/, "");

  const redirectWithStatus = (params: Record<string, string>) => {
    const target = new URL(returnTo, appUrl);
    for (const [k, v] of Object.entries(params)) {
      target.searchParams.set(k, v);
    }
    return NextResponse.redirect(target.toString());
  };

  try {
    const user = await requireDbUser();
    if (!user) {
      return redirectWithStatus({
        socialError: "Please sign in to finish connecting your account.",
      });
    }

    const oauthError = url.searchParams.get("error");
    if (oauthError) {
      const errorMessage =
        url.searchParams.get("error_message") ||
        `Connection failed (${oauthError}).`;
      return redirectWithStatus({ socialError: errorMessage });
    }

    const connectedPlatform = url.searchParams.get("connected");
    const accountId = url.searchParams.get("accountId");
    const usernameParam = url.searchParams.get("username");
    const profileIdParam = url.searchParams.get("profileId");

    if (!connectedPlatform || !accountId) {
      return redirectWithStatus({
        socialError: "Missing connection details from Zernio callback.",
      });
    }

    // Verify the profileId (if present) belongs to the logged-in user
    if (profileIdParam) {
      const ownedProfile = await prisma.zernioProfile.findFirst({
        where: { userId: user.id, zernioProfileId: profileIdParam },
      });
      if (!ownedProfile) {
        return redirectWithStatus({
          socialError: "Zernio profile mismatch. Please try connecting again.",
        });
      }
    }

    const prismaPlatform = toPrismaPlatform(connectedPlatform);
    if (!prismaPlatform) {
      return redirectWithStatus({
        socialError: `Unsupported platform: ${connectedPlatform}`,
      });
    }

    let handle = usernameParam || connectedPlatform;
    let displayName = usernameParam || connectedPlatform;
    let avatarUrl: string | null = null;
    let followersCount = 0;

    // Fetch richer metadata (displayName, avatarUrl) from Zernio if available
    if (process.env.ZERNIO_API_KEY && profileIdParam) {
      try {
        const zernio = getZernioClient();
        const res = await zernio.accounts.listAccounts({
          query: { profileId: profileIdParam },
        });
        const accounts = (res.data?.accounts ?? []) as Array<{
          _id?: string;
          username?: string;
          displayName?: string;
          profilePicture?: string;
          avatarUrl?: string;
          followersCount?: number;
        }>;
        const matched = accounts.find((a) => a._id === accountId);
        if (matched) {
          handle = matched.username || handle;
          displayName = matched.displayName || matched.username || displayName;
          avatarUrl = matched.profilePicture ?? matched.avatarUrl ?? null;
          followersCount = matched.followersCount ?? 0;
        }
      } catch (metaError) {
        console.warn(
          "[GET /api/social/callback] Could not fetch extended account metadata:",
          metaError
        );
      }
    }

    await prisma.socialAccount.upsert({
      where: {
        userId_platform: {
          userId: user.id,
          platform: prismaPlatform,
        },
      },
      update: {
        zernioAccountId: accountId,
        handle,
        displayName,
        avatarUrl,
        followersCount,
        status: AccountStatus.CONNECTED,
      },
      create: {
        userId: user.id,
        platform: prismaPlatform,
        zernioAccountId: accountId,
        handle,
        displayName,
        avatarUrl,
        followersCount,
        status: AccountStatus.CONNECTED,
      },
    });

    await prisma.activityLog
      .create({
        data: {
          userId: user.id,
          type: ActivityType.ACCOUNT_CONNECTED,
          platform: prismaPlatform,
          message: `Connected ${handle} (${connectedPlatform}) via Zernio`,
        },
      })
      .catch(() => {});

    return redirectWithStatus({
      socialConnected: connectedPlatform,
    });
  } catch (error) {
    console.error("[GET /api/social/callback] Error:", error);
    return redirectWithStatus({
      socialError: "Failed to save connected social account.",
    });
  }
}
