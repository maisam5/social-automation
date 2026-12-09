import type { MediaType, SocialPlatform } from "@prisma/client";

export interface PublishPayload {
  postId: string;
  caption: string;
  mediaUrl: string | null;
  mediaType: MediaType;
  handle: string;
  accessToken: string | null;
}

export interface PublishResult {
  success: boolean;
  platform: SocialPlatform;
  externalPostId?: string;
  estimatedReach?: number;
  error?: string;
}

export type PlatformPublisher = (
  payload: PublishPayload
) => Promise<PublishResult>;
