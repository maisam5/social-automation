import type { ComponentType, SVGProps } from "react";
import type { StaticImageData } from "next/image";

export type PlatformId = "twitter" | "linkedin" | "facebook" | "instagram";

export interface Platform {
  id: PlatformId;
  name: string;
  shortName: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  description: string;
  accentBg: string;
  accentText: string;
  charLimit: number;
}

export type PostStatus = "scheduled" | "published" | "draft";

export interface SocialPost {
  _id: string;
  user: string;
  content: string;
  platforms: PlatformId[];
  mediaUrl?: StaticImageData | string;
  mediaType?: "image" | "video";
  scheduledFor: string;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
  engagement?: {
    impressions: number;
    clicks: number;
  };
}

export interface SocialAccount {
  _id: string;
  zernioAccountId: string;
  handle: string;
  displayName: string;
  platform: PlatformId;
  followers: string;
  status: "connected" | "disconnected";
  createdAt: string;
  updatedAt: string;
  user: string;
}

export interface ActivityEvent {
  _id: string;
  user: string;
  actionType: "POST_PUBLISHED" | "POST_SCHEDULED" | "AI_GENERATED" | "ACCOUNT_CONNECTED";
  platform?: PlatformId;
  description: string;
  relatedPost: {
    _id: string;
    content: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export type ToneOption = "Professional" | "Conversational" | "Witty" | "Minimalist" | "Storyteller";

export interface AIGeneration {
  _id: string;
  user: string;
  prompt: string;
  content: string;
  mediaUrl?: StaticImageData | string;
  mediaType?: "image";
  tone: ToneOption;
  createdAt: string;
  updatedAt: string;
}
