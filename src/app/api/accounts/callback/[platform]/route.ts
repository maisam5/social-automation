import { NextResponse } from "next/server";
import { AccountStatus, ActivityType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireDbUser } from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { SANDBOX_PROFILES, toPrismaPlatform } from "@/lib/platforms";

export async function GET(
  req: Request,
  context: { params: Promise<{ platform: string }> }
) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.redirect(`${appUrl}/login`);
    }

    const { platform: rawPlatform } = await context.params;
    const platform = toPrismaPlatform(rawPlatform);
    if (!platform) {
      return NextResponse.redirect(`${appUrl}/accounts?error=invalid_platform`);
    }

    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const oauthError = url.searchParams.get("error");

    if (oauthError || !code) {
      return NextResponse.redirect(
        `${appUrl}/accounts?error=${encodeURIComponent(oauthError ?? "missing_code")}`
      );
    }

    // Store encrypted authorization code/token exchange payload
    const profile = SANDBOX_PROFILES[platform];
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 60);

    const account = await prisma.socialAccount.upsert({
      where: { userId_platform: { userId: user.id, platform } },
      update: {
        status: AccountStatus.CONNECTED,
        accessToken: encryptToken(`oauth_code_${code}`),
        tokenExpiresAt: expiresAt,
      },
      create: {
        userId: user.id,
        platform,
        handle: profile.handle,
        displayName: profile.displayName,
        followersCount: profile.followersCount,
        accessToken: encryptToken(`oauth_code_${code}`),
        tokenExpiresAt: expiresAt,
        status: AccountStatus.CONNECTED,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        type: ActivityType.ACCOUNT_CONNECTED,
        platform,
        message: `Connected ${account.handle} (${platform}) via OAuth 2.0`,
      },
    });

    return NextResponse.redirect(
      `${appUrl}/accounts?connected=${encodeURIComponent(rawPlatform)}`
    );
  } catch (error) {
    console.error("[GET /api/accounts/callback/[platform]] Error:", error);
    return NextResponse.redirect(`${appUrl}/accounts?error=oauth_failed`);
  }
}
