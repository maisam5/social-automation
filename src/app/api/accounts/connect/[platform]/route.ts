import { NextResponse } from "next/server";
import { AccountStatus, ActivityType, SocialPlatform } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireDbUser } from "@/lib/auth";
import { encryptToken } from "@/lib/crypto";
import { checkAccountConnectionLimit } from "@/lib/limits";
import {
  formatCompactNumber,
  SANDBOX_PROFILES,
  toPrismaPlatform,
  toUiPlatformId,
} from "@/lib/platforms";

function buildOAuthUrl(platform: SocialPlatform, state: string): string | null {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const uiSlug = toUiPlatformId(platform);
  const redirectUri = encodeURIComponent(
    `${appUrl}/api/accounts/callback/${uiSlug}`
  );

  if (platform === SocialPlatform.X && process.env.X_CLIENT_ID) {
    return `https://twitter.com/i/oauth2/authorize?response_type=code&client_id=${process.env.X_CLIENT_ID}&redirect_uri=${redirectUri}&scope=tweet.read%20tweet.write%20users.read%20offline.access&state=${state}&code_challenge=challenge&code_challenge_method=plain`;
  }

  if (platform === SocialPlatform.LINKEDIN && process.env.LINKEDIN_CLIENT_ID) {
    return `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${process.env.LINKEDIN_CLIENT_ID}&redirect_uri=${redirectUri}&scope=openid%20profile%20w_member_social&state=${state}`;
  }

  if (
    (platform === SocialPlatform.INSTAGRAM ||
      platform === SocialPlatform.FACEBOOK) &&
    process.env.META_APP_ID
  ) {
    const scope =
      platform === SocialPlatform.INSTAGRAM
        ? "instagram_basic,instagram_content_publish,pages_show_list"
        : "pages_manage_posts,pages_read_engagement,pages_show_list";
    return `https://www.facebook.com/v20.0/dialog/oauth?client_id=${process.env.META_APP_ID}&redirect_uri=${redirectUri}&scope=${encodeURIComponent(scope)}&state=${state}`;
  }

  return null;
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ platform: string }> }
) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { platform: rawPlatform } = await context.params;
    const platform = toPrismaPlatform(rawPlatform);
    if (!platform) {
      return NextResponse.json(
        { error: `Unsupported platform: ${rawPlatform}` },
        { status: 400 }
      );
    }

    // Check if already connected
    const existing = await prisma.socialAccount.findUnique({
      where: { userId_platform: { userId: user.id, platform } },
    });

    if (!existing) {
      const currentCount = await prisma.socialAccount.count({
        where: { userId: user.id, status: AccountStatus.CONNECTED },
      });

      const limitCheck = checkAccountConnectionLimit(user.plan, currentCount);
      if (!limitCheck.allowed) {
        return NextResponse.json(
          { error: limitCheck.reason, code: "PLAN_LIMIT_REACHED" },
          { status: 403 }
        );
      }
    }

    // If real OAuth credentials are configured, initiate OAuth 2.0 redirect
    const state = Buffer.from(
      JSON.stringify({ userId: user.id, platform, ts: Date.now() })
    ).toString("base64url");
    const oauthUrl = buildOAuthUrl(platform, state);

    if (oauthUrl) {
      return NextResponse.json({ mode: "oauth", authUrl: oauthUrl });
    }

    // Clean Sandbox/Demo Connect fallback when provider OAuth keys aren't set
    const sandbox = SANDBOX_PROFILES[platform];
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 60);

    const account = await prisma.socialAccount.upsert({
      where: { userId_platform: { userId: user.id, platform } },
      update: {
        status: AccountStatus.CONNECTED,
        accessToken: encryptToken(`sandbox_${platform.toLowerCase()}_token`),
        refreshToken: encryptToken(`sandbox_${platform.toLowerCase()}_refresh`),
        tokenExpiresAt: expiresAt,
      },
      create: {
        userId: user.id,
        platform,
        handle: sandbox.handle,
        displayName: sandbox.displayName,
        followersCount: sandbox.followersCount,
        accessToken: encryptToken(`sandbox_${platform.toLowerCase()}_token`),
        refreshToken: encryptToken(`sandbox_${platform.toLowerCase()}_refresh`),
        tokenExpiresAt: expiresAt,
        status: AccountStatus.CONNECTED,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        type: ActivityType.ACCOUNT_CONNECTED,
        platform,
        message: `Connected ${account.handle} (${platform}) via Studio OAuth Sandbox`,
      },
    });

    return NextResponse.json({
      mode: "sandbox",
      account: {
        _id: account.id,
        zernioAccountId: account.id,
        handle: account.handle,
        displayName: account.displayName,
        platform: toUiPlatformId(account.platform),
        followers: formatCompactNumber(account.followersCount),
        followersCount: account.followersCount,
        status: "connected",
        createdAt: account.createdAt.toISOString(),
        updatedAt: account.updatedAt.toISOString(),
        user: account.userId,
      },
    });
  } catch (error) {
    console.error("[POST /api/accounts/connect/[platform]] Error:", error);
    return NextResponse.json(
      { error: "Failed to connect social account" },
      { status: 500 }
    );
  }
}
