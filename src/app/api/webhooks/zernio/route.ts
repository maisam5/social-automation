import { NextResponse } from "next/server";
import { ScheduledPostStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyZernioWebhookSignature } from "@/lib/zernio";

interface ZernioWebhookPlatformEntry {
  platform?: string;
  status?: string;
  error?: string | { code?: string; message?: string };
  errorMessage?: string;
}

interface ZernioWebhookPayload {
  id?: string;
  event?: string;
  data?: {
    postId?: string;
    id?: string;
    _id?: string;
    status?: string;
    error?: string | { message?: string };
    errorMessage?: string;
    post?: {
      _id?: string;
      id?: string;
      status?: string;
      errorMessage?: string;
    };
    platforms?: ZernioWebhookPlatformEntry[];
  };
}

function resolvePostStatus(
  eventName: string | undefined,
  rawStatus: string | undefined
): ScheduledPostStatus | null {
  const normalizedEvent = (eventName ?? "").toLowerCase();
  const normalizedStatus = (rawStatus ?? "").toLowerCase();

  if (
    normalizedEvent === "post.published" ||
    normalizedStatus === "published"
  ) {
    return ScheduledPostStatus.PUBLISHED;
  }

  if (
    normalizedEvent === "post.failed" ||
    normalizedEvent === "post.partial" ||
    normalizedStatus === "failed"
  ) {
    return ScheduledPostStatus.FAILED;
  }

  if (
    normalizedEvent === "post.scheduled" ||
    normalizedStatus === "scheduled"
  ) {
    return ScheduledPostStatus.SCHEDULED;
  }

  return null;
}

function extractErrorMessage(payload: ZernioWebhookPayload): string | null {
  const data = payload.data;
  if (!data) return null;

  if (typeof data.errorMessage === "string" && data.errorMessage.trim()) {
    return data.errorMessage.trim();
  }

  if (typeof data.error === "string" && data.error.trim()) {
    return data.error.trim();
  }

  if (
    typeof data.error === "object" &&
    data.error !== null &&
    typeof data.error.message === "string" &&
    data.error.message.trim()
  ) {
    return data.error.message.trim();
  }

  if (data.post?.errorMessage?.trim()) {
    return data.post.errorMessage.trim();
  }

  if (Array.isArray(data.platforms)) {
    const platformErrors = data.platforms
      .map((p) => {
        if (typeof p.errorMessage === "string" && p.errorMessage.trim()) {
          return `${p.platform ?? "platform"}: ${p.errorMessage.trim()}`;
        }
        if (typeof p.error === "string" && p.error.trim()) {
          return `${p.platform ?? "platform"}: ${p.error.trim()}`;
        }
        if (
          typeof p.error === "object" &&
          p.error !== null &&
          typeof p.error.message === "string" &&
          p.error.message.trim()
        ) {
          return `${p.platform ?? "platform"}: ${p.error.message.trim()}`;
        }
        return null;
      })
      .filter((msg): msg is string => Boolean(msg));

    if (platformErrors.length > 0) {
      return platformErrors.join("; ");
    }
  }

  return null;
}

export async function POST(req: Request) {
  try {
    const webhookSecret = process.env.ZERNIO_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return NextResponse.json(
        { error: "ZERNIO_WEBHOOK_SECRET is not configured." },
        { status: 503 }
      );
    }

    // Read raw body BEFORE parsing JSON so HMAC-SHA256 matches exact bytes
    const rawBody = await req.text();
    const signatureHeader = req.headers.get("x-zernio-signature");

    const isValid = verifyZernioWebhookSignature(
      rawBody,
      signatureHeader,
      webhookSecret
    );

    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    let payload: ZernioWebhookPayload;
    try {
      payload = JSON.parse(rawBody) as ZernioWebhookPayload;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON webhook payload." },
        { status: 400 }
      );
    }

    const eventName =
      payload.event ?? req.headers.get("x-zernio-event") ?? undefined;
    const zernioPostId =
      payload.data?.postId ??
      payload.data?.post?._id ??
      payload.data?.post?.id ??
      payload.data?._id ??
      payload.data?.id;

    const nextStatus = resolvePostStatus(
      eventName,
      payload.data?.status ?? payload.data?.post?.status
    );

    if (!zernioPostId || !nextStatus) {
      // Acknowledge non-post or informational events cleanly with 200
      return NextResponse.json({ received: true, ignored: true });
    }

    const errorMessage =
      nextStatus === ScheduledPostStatus.FAILED
        ? extractErrorMessage(payload) ?? "Post publishing failed in Zernio."
        : null;

    const updated = await prisma.scheduledPost.updateMany({
      where: { zernioPostId },
      data: {
        status: nextStatus,
        errorMessage,
      },
    });

    return NextResponse.json({
      received: true,
      updatedCount: updated.count,
      status: nextStatus.toLowerCase(),
    });
  } catch (error) {
    console.error("[POST /api/webhooks/zernio] Error:", error);
    return NextResponse.json(
      { error: "Failed to process Zernio webhook." },
      { status: 500 }
    );
  }
}
