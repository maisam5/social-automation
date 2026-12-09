import { SocialPlatform } from "@prisma/client";
import { publishToX } from "./x";
import { publishToLinkedIn } from "./linkedin";
import { publishToInstagram } from "./instagram";
import { publishToFacebook } from "./facebook";
import type { PlatformPublisher, PublishPayload, PublishResult } from "./types";

const PUBLISHERS: Record<SocialPlatform, PlatformPublisher> = {
  [SocialPlatform.X]: publishToX,
  [SocialPlatform.LINKEDIN]: publishToLinkedIn,
  [SocialPlatform.INSTAGRAM]: publishToInstagram,
  [SocialPlatform.FACEBOOK]: publishToFacebook,
};

export async function dispatchToPlatform(
  platform: SocialPlatform,
  payload: PublishPayload
): Promise<PublishResult> {
  const publisher = PUBLISHERS[platform];
  return publisher(payload);
}
