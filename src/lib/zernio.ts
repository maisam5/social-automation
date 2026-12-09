import crypto from "crypto";
import Zernio, {
  RateLimitError,
  ValidationError,
  ZernioApiError,
} from "@zernio/node";
import { prisma } from "@/lib/prisma";

export type SupportedZernioPlatform =
  | "twitter"
  | "linkedin"
  | "instagram"
  | "facebook";

export class ZernioConfigError extends Error {
  constructor(message = "ZERNIO_API_KEY is not configured on the server.") {
    super(message);
    this.name = "ZernioConfigError";
  }
}

let cachedClient: Zernio | null = null;

export function getZernioClient(): Zernio {
  const apiKey = process.env.ZERNIO_API_KEY;
  if (!apiKey) {
    throw new ZernioConfigError();
  }
  if (!cachedClient) {
    cachedClient = new Zernio({
      apiKey,
      timeout: 25_000,
    });
  }
  return cachedClient;
}

export function toZernioPlatform(
  input: string
): SupportedZernioPlatform | null {
  switch (input.toLowerCase()) {
    case "twitter":
    case "x":
      return "twitter";
    case "linkedin":
      return "linkedin";
    case "instagram":
      return "instagram";
    case "facebook":
      return "facebook";
    default:
      return null;
  }
}

/**
 * Ensures the user has a Zernio profile stored in `zernio_profiles`.
 * Creates one in Zernio on first use and persists its `zernioProfileId`.
 */
export async function ensureZernioProfile(user: {
  id: string;
  name: string | null;
  email: string;
}): Promise<string> {
  const existing = await prisma.zernioProfile.findUnique({
    where: { userId: user.id },
  });

  if (existing) {
    return existing.zernioProfileId;
  }

  const zernio = getZernioClient();
  const profileName = (user.name?.trim() || user.email).slice(0, 80);

  try {
    const response = await zernio.profiles.createProfile({
      body: {
        name: profileName,
        externalId: user.id,
      },
    });

    const profileObj = response.data?.profile as
      | { _id?: string; id?: string }
      | undefined;
    const zernioProfileId = profileObj?._id ?? profileObj?.id;

    if (!zernioProfileId) {
      throw new Error("Zernio did not return a profile ID.");
    }

    await prisma.zernioProfile.upsert({
      where: { userId: user.id },
      update: { zernioProfileId },
      create: {
        userId: user.id,
        zernioProfileId,
      },
    });

    return zernioProfileId;
  } catch (error) {
    // Handle race or already-existing profile with same externalId (HTTP 409)
    if (error instanceof ZernioApiError && error.statusCode === 409) {
      const listed = await zernio.profiles.listProfiles();
      const profiles = (listed.data?.profiles ?? []) as Array<{
        _id?: string;
        id?: string;
        externalId?: string;
      }>;
      const matched = profiles.find((p) => p.externalId === user.id);
      const matchedId = matched?._id ?? matched?.id;
      if (matchedId) {
        await prisma.zernioProfile.upsert({
          where: { userId: user.id },
          update: { zernioProfileId: matchedId },
          create: {
            userId: user.id,
            zernioProfileId: matchedId,
          },
        });
        return matchedId;
      }
    }
    throw error;
  }
}

/**
 * Verifies the `X-Zernio-Signature` HMAC-SHA256 hex signature against the raw request body.
 */
export function verifyZernioWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string
): boolean {
  if (!signatureHeader || !webhookSecret) {
    return false;
  }

  const normalized = signatureHeader.trim().replace(/^sha256=/i, "");
  if (!/^[0-9a-fA-F]+$/.test(normalized) || normalized.length % 2 !== 0) {
    return false;
  }

  const expectedHex = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  const sigBuf = Buffer.from(normalized, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");

  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

/**
 * Maps Zernio SDK and network errors to clean HTTP status codes and user-facing messages.
 */
export function mapZernioError(error: unknown): {
  status: number;
  message: string;
} {
  if (error instanceof ZernioConfigError) {
    return { status: 503, message: error.message };
  }

  if (error instanceof RateLimitError) {
    const retry = error.retryAfter ?? error.getSecondsUntilReset?.();
    return {
      status: 429,
      message: retry
        ? `Zernio rate limit reached. Please retry in ${retry} seconds.`
        : "Zernio rate limit reached. Please try again shortly.",
    };
  }

  if (error instanceof ValidationError) {
    return {
      status: 400,
      message: error.message || "Invalid request sent to Zernio.",
    };
  }

  if (error instanceof ZernioApiError) {
    const status =
      error.statusCode >= 400 && error.statusCode < 600
        ? error.statusCode
        : 502;
    return {
      status,
      message: error.message || "Zernio API request failed.",
    };
  }

  if (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  ) {
    return {
      status: 504,
      message: "Zernio request timed out. Please try again.",
    };
  }

  return {
    status: 502,
    message:
      error instanceof Error
        ? error.message
        : "Unexpected error communicating with Zernio.",
  };
}
