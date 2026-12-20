import { NextResponse } from "next/server";
import { z } from "zod";
import { ActivityType } from "@prisma/client";
import { requireDbUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AiServiceError, generateSocialDraft } from "@/lib/ai";
import { checkRateLimit } from "@/lib/rate-limit";

const generateSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, "Prompt must be at least 3 characters.")
    .max(2000, "Prompt must be 2,000 characters or fewer."),
  tone: z
    .enum([
      "Professional",
      "Conversational",
      "Witty",
      "Minimalist",
      "Storyteller",
    ])
    .default("Conversational"),
  generateImage: z.boolean().default(false),
});

export async function POST(req: Request) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = checkRateLimit(`generate:${user.id}`, {
      limit: 10,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Rate limit exceeded. Please wait ${rate.retryAfterSeconds}s before generating again.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = generateSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message ?? "Invalid request payload." },
        { status: 400 }
      );
    }

    const { prompt, tone, generateImage } = parsed.data;

    const { content, mediaUrl, imageError } = await generateSocialDraft({
      prompt,
      tone,
      generateImage,
      userId: user.id,
    });

    const generation = await prisma.generation.create({
      data: {
        userId: user.id,
        prompt,
        content,
        tone,
        mediaUrl,
      },
    });

    // Best-effort activity log
    await prisma.activityLog
      .create({
        data: {
          userId: user.id,
          type: ActivityType.AI_DRAFT_CREATED,
          message: `Generated a ${tone} AI draft`,
        },
      })
      .catch(() => {});

    return NextResponse.json(
      {
        generation: {
          id: generation.id,
          _id: generation.id,
          userId: generation.userId,
          user: generation.userId,
          prompt: generation.prompt,
          content: generation.content,
          tone: generation.tone,
          mediaUrl: generation.mediaUrl,
          mediaType: generation.mediaUrl ? "image" : undefined,
          createdAt: generation.createdAt.toISOString(),
          updatedAt: generation.updatedAt.toISOString(),
        },
        imageError: generateImage && !mediaUrl ? imageError : null,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof AiServiceError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    console.error("[POST /api/generate] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate content." },
      { status: 500 }
    );
  }
}
