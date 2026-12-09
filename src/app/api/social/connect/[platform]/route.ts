import { NextResponse } from "next/server";
import { z } from "zod";
import { AccountStatus } from "@prisma/client";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkAccountConnectionLimit } from "@/lib/limits";
import { toPrismaPlatform } from "@/lib/platforms";
import {
  ensureZernioProfile,
  getZernioClient,
  mapZernioError,
  toZernioPlatform,
} from "@/lib/zernio";

const paramsSchema = z.object({
  platform: z.string().trim().min(1, "Platform is required."),
});

export async function GET(
  req: Request,
  context: { params: Promise<{ platform: string }> }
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
        { error: parsed.error.issues[0]?.message ?? "Invalid platform." },
        { status: 400 }
      );
    }

    const zernioPlatform = toZernioPlatform(parsed.data.platform);
    const prismaPlatform = toPrismaPlatform(parsed.data.platform);
    if (!zernioPlatform || !prismaPlatform) {
      return NextResponse.json(
        {
          error: `Unsupported platform "${parsed.data.platform}". Supported: twitter, linkedin, instagram, facebook.`,
        },
        { status: 400 }
      );
    }

    // Enforce plan connected-account limits (Starter: 2, Plus: 4, Pro Plus: 10)
    const alreadyConnected = await prisma.socialAccount.findUnique({
      where: {
        userId_platform: { userId: user.id, platform: prismaPlatform },
      },
      select: { id: true, status: true },
    });

    if (!alreadyConnected || alreadyConnected.status !== AccountStatus.CONNECTED) {
      const currentConnectedCount = await prisma.socialAccount.count({
        where: { userId: user.id, status: AccountStatus.CONNECTED },
      });
      const limitCheck = checkAccountConnectionLimit(
        user.plan,
        currentConnectedCount
      );
      if (!limitCheck.allowed) {
        return NextResponse.json(
          { error: limitCheck.reason, code: "PLAN_LIMIT_REACHED" },
          { status: 403 }
        );
      }
    }

    const { searchParams } = new URL(req.url);
    const returnToRaw = searchParams.get("returnTo") ?? "/ai-composer";
    // Only allow safe relative paths to prevent open redirects
    const returnTo =
      returnToRaw.startsWith("/") && !returnToRaw.startsWith("//")
        ? returnToRaw
        : "/ai-composer";

    const appUrl = (
      process.env.NEXT_PUBLIC_APP_URL ?? new URL(req.url).origin
    ).replace(/\/+$/, "");

    const redirectUrl = `${appUrl}/api/social/callback?returnTo=${encodeURIComponent(
      returnTo
    )}`;

    const profileId = await ensureZernioProfile(user);
    const zernio = getZernioClient();

    const connectRes = await zernio.connect.getConnectUrl({
      path: { platform: zernioPlatform },
      query: {
        profileId,
        redirect_url: redirectUrl,
      },
    });

    const authUrl = connectRes.data?.authUrl;
    if (!authUrl) {
      return NextResponse.json(
        { error: "Zernio did not return an OAuth authorization URL." },
        { status: 502 }
      );
    }

    const wantsJson =
      searchParams.get("format") === "json" ||
      req.headers.get("accept")?.includes("application/json");

    if (wantsJson) {
      return NextResponse.json({
        authUrl,
        platform: zernioPlatform,
        profileId,
      });
    }

    return NextResponse.redirect(authUrl);
  } catch (error) {
    const mapped = mapZernioError(error);
    console.error("[GET /api/social/connect/[platform]] Error:", error);
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status }
    );
  }
}
