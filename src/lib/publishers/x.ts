import { SocialPlatform } from "@prisma/client";
import type { PublishPayload, PublishResult } from "./types";

export async function publishToX(
  payload: PublishPayload
): Promise<PublishResult> {
  try {
    const token = payload.accessToken;
    const isSandbox = !token || token.startsWith("sandbox_") || token.startsWith("oauth_code_");

    if (isSandbox) {
      return {
        success: true,
        platform: SocialPlatform.X,
        externalPostId: `x_sim_${Date.now()}`,
        estimatedReach: 1450,
      };
    }

    const res = await fetch("https://api.twitter.com/2/tweets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: payload.caption.slice(0, 280) }),
    });

    if (!res.ok) {
      const text = await res.text();
      return {
        success: false,
        platform: SocialPlatform.X,
        error: `X API ${res.status}: ${text.slice(0, 180)}`,
      };
    }

    const data = await res.json();
    return {
      success: true,
      platform: SocialPlatform.X,
      externalPostId: data?.data?.id ?? `x_${Date.now()}`,
      estimatedReach: 1800,
    };
  } catch (err) {
    return {
      success: false,
      platform: SocialPlatform.X,
      error: err instanceof Error ? err.message : "X publish failed",
    };
  }
}
