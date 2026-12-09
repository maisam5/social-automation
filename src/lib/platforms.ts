import { SocialPlatform } from "@prisma/client";
import type { PlatformId } from "@/types/social";

export function toPrismaPlatform(input: string): SocialPlatform | null {
  switch (input.toLowerCase()) {
    case "twitter":
    case "x":
      return SocialPlatform.X;
    case "linkedin":
      return SocialPlatform.LINKEDIN;
    case "instagram":
      return SocialPlatform.INSTAGRAM;
    case "facebook":
      return SocialPlatform.FACEBOOK;
    default:
      return null;
  }
}

export function toUiPlatformId(platform: SocialPlatform): PlatformId {
  switch (platform) {
    case SocialPlatform.X:
      return "twitter";
    case SocialPlatform.LINKEDIN:
      return "linkedin";
    case SocialPlatform.INSTAGRAM:
      return "instagram";
    case SocialPlatform.FACEBOOK:
      return "facebook";
  }
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(num);
}

export const SANDBOX_PROFILES: Record<
  SocialPlatform,
  { handle: string; displayName: string; followersCount: number }
> = {
  [SocialPlatform.X]: {
    handle: "@studiosolaris",
    displayName: "Studio Solaris",
    followersCount: 19800,
  },
  [SocialPlatform.LINKEDIN]: {
    handle: "Studio Solaris HQ",
    displayName: "Studio Solaris",
    followersCount: 14200,
  },
  [SocialPlatform.INSTAGRAM]: {
    handle: "@studio.solaris",
    displayName: "Studio Solaris",
    followersCount: 28400,
  },
  [SocialPlatform.FACEBOOK]: {
    handle: "Studio Solaris Community",
    displayName: "Studio Solaris",
    followersCount: 9600,
  },
};
