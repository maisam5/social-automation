import { GoogleGenAI, Modality } from "@google/genai";
import { v2 as cloudinary } from "cloudinary";

export class AiServiceError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = "AiServiceError";
    this.status = status;
  }
}

// Override with GEMINI_IMAGE_MODEL in .env if needed.
const IMAGE_MODELS = [
  process.env.GEMINI_IMAGE_MODEL,
  "gemini-3.1-flash-lite-image",
  "gemini-3.1-flash-image",
].filter((m, i, arr): m is string => Boolean(m) && arr.indexOf(m) === i);

const TONE_GUIDANCE: Record<string, string> = {
  Professional:
    "Authoritative, clear, and polished. Lead with an insightful hook, deliver structured value, and close with a thoughtful call to discussion.",
  Conversational:
    "Warm, approachable, and human. Write like a founder or creator sharing a genuine takeaway with peers.",
  Witty:
    "Clever, punchy, and sharp without trying too hard. Use a crisp hook, light humor, and a memorable closer.",
  Minimalist:
    "Ultra-concise, high-signal, and scannable. Short lines, zero fluff, maximum clarity.",
  Storyteller:
    "Narrative-driven. Open with a vivid moment or tension, walk through the lesson, and end with a resonant takeaway.",
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AiServiceError(
      "GEMINI_API_KEY is not configured on the server.",
      503
    );
  }
  return new GoogleGenAI({ apiKey });
}

function configureCloudinary(): boolean {
  if (process.env.CLOUDINARY_URL) {
    cloudinary.config({ secure: true });
    return true;
  }

  if (
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  ) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    return true;
  }

  return false;
}

async function uploadImageToStorage(
  buffer: Buffer,
  mimeType: string,
  userId: string
): Promise<string | null> {
  if (configureCloudinary()) {
    const result = await new Promise<{ secure_url: string }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `scheduler-studio/${userId}/ai-generated`,
            resource_type: "image",
          },
          (err, uploadResult) => {
            if (err || !uploadResult) {
              reject(err ?? new Error("Cloudinary upload failed"));
              return;
            }
            resolve({ secure_url: uploadResult.secure_url });
          }
        );
        stream.end(buffer);
      }
    );
    return result.secure_url;
  }

  // Fallback to inline data URI in local dev when Cloudinary keys aren't set
  return `data:${mimeType};base64,${buffer.toString("base64")}`;
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new AiServiceError(timeoutMessage, 504)),
          timeoutMs
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function mapGeminiError(error: unknown): AiServiceError {
  if (error instanceof AiServiceError) {
    return error;
  }

  const rawMessage = error instanceof Error ? error.message : String(error);
  console.error("[generateSocialDraft] Gemini API error:", rawMessage);
  const statusCode =
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof (error as { status?: unknown }).status === "number"
      ? (error as { status: number }).status
      : undefined;

  if (
    statusCode === 429 ||
    /rate limit|quota|resource_exhausted|429/i.test(rawMessage)
  ) {
    return new AiServiceError(
      "AI generation rate limit reached. Please wait a moment and try again.",
      429
    );
  }

  if (statusCode === 401 || statusCode === 403 || /api key/i.test(rawMessage)) {
    return new AiServiceError(
      "AI provider authentication failed. Check your GEMINI_API_KEY configuration.",
      502
    );
  }

  if (/timeout|aborted|deadline/i.test(rawMessage)) {
    return new AiServiceError(
      "AI generation timed out. Please try again.",
      504
    );
  }

  return new AiServiceError(
    "Failed to generate content with the AI model. Please try again.",
    502
  );
}

/**
 * Generates a tone-aware social media post using Google Gemini,
 * and optionally generates an accompanying image and uploads it to Cloudinary.
 */
export async function generateSocialDraft(params: {
  prompt: string;
  tone: string;
  generateImage: boolean;
  userId: string;
}): Promise<{
  content: string;
  mediaUrl: string | null;
  imageError: string | null;
}> {
  const ai = getGeminiClient();
  const toneGuide =
    TONE_GUIDANCE[params.tone] ?? TONE_GUIDANCE.Conversational;

  const systemInstruction = [
    "You are an expert social media strategist and copywriter.",
    `Write a single ready-to-publish social media post in a ${params.tone} tone.`,
    `Tone guidance: ${toneGuide}`,
    "Guidelines:",
    "- Start with a strong opening hook.",
    "- Keep paragraphs short and easy to scan on mobile.",
    "- Include 2 to 4 relevant, natural hashtags at the end.",
    "- Do NOT wrap the response in quotes, markdown code fences, or add preamble like 'Here is your post:'. Return only the post copy.",
  ].join("\n");

  let content: string;
  try {
    const textResponse = await withTimeout(
      ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: params.prompt,
        config: {
          systemInstruction,
          temperature: 0.8,
        },
      }),
      25_000,
      "AI text generation timed out."
    );

    content = (textResponse.text ?? "").trim();
    if (!content) {
      throw new AiServiceError("AI model returned an empty response.", 502);
    }
  } catch (error) {
    throw mapGeminiError(error);
  }

  let mediaUrl: string | null = null;
  let imageError: string | null = null;
  if (params.generateImage) {
    // Imagen 3 (imagen-3.0-generate-002) is retired, so images were silently
    // skipped. Use Gemini's native image models instead, trying a fallback.
    const imagePrompt = [
      "Create one clean, editorial, high-craft image to accompany this social media post.",
      `Topic: ${params.prompt}`,
      `Post copy: ${content.slice(0, 600)}`,
      "Style: warm modern photography or minimal graphic illustration.",
      "Do not put any text, letters, logos or watermarks in the image. Landscape 16:9.",
    ].join("\n");

    for (const model of IMAGE_MODELS) {
      try {
        const imageResponse = await withTimeout(
          ai.models.generateContent({
            model,
            contents: imagePrompt,
            config: {
              responseModalities: [Modality.IMAGE],
              imageConfig: { aspectRatio: "16:9" },
            },
          }),
          60_000,
          "AI image generation timed out."
        );

        const parts = imageResponse.candidates?.[0]?.content?.parts ?? [];
        const imagePart = parts.find((p) => p.inlineData?.data);
        if (!imagePart?.inlineData?.data) {
          throw new Error(`Model ${model} returned no image data.`);
        }

        const mimeType = imagePart.inlineData.mimeType || "image/png";
        const buffer = Buffer.from(imagePart.inlineData.data, "base64");
        mediaUrl = await uploadImageToStorage(buffer, mimeType, params.userId);
        imageError = null;
        break;
      } catch (imgError) {
        const msg = imgError instanceof Error ? imgError.message : String(imgError);
        console.warn(`[generateSocialDraft] Image model ${model} failed:`, msg);
        if (/quota|429|resource_exhausted/i.test(msg)) {
          imageError =
            "Gemini image quota reached. Enable billing on your Gemini API key.";
          break;
        }
        imageError = "Image could not be generated this time.";
      }
    }

  }

  return { content, mediaUrl, imageError };
}
