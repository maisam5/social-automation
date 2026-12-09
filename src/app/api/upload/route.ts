import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { requireDbUser } from "@/lib/auth";

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB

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

export async function POST(req: Request) {
  try {
    const user = await requireDbUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing file in form-data payload" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 25MB upload limit" },
        { status: 413 }
      );
    }

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");
    if (!isImage && !isVideo) {
      return NextResponse.json(
        { error: "Only image and video uploads are supported" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mediaType = isVideo ? "VIDEO" : "IMAGE";

    const hasCloudinary = configureCloudinary();

    if (hasCloudinary) {
      const uploadResult = await new Promise<{
        secure_url: string;
        public_id: string;
      }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `scheduler-studio/${user.id}`,
            resource_type: isVideo ? "video" : "image",
          },
          (err, result) => {
            if (err || !result) {
              reject(err ?? new Error("Cloudinary upload failed"));
              return;
            }
            resolve({
              secure_url: result.secure_url,
              public_id: result.public_id,
            });
          }
        );
        stream.end(buffer);
      });

      return NextResponse.json({
        url: uploadResult.secure_url,
        publicId: uploadResult.public_id,
        mediaType,
      });
    }

    // Local/dev fallback when CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY are not yet configured
    if (isImage && file.size <= 2 * 1024 * 1024) {
      const base64 = buffer.toString("base64");
      return NextResponse.json({
        url: `data:${file.type};base64,${base64}`,
        publicId: `local-${Date.now()}`,
        mediaType,
        storage: "inline-fallback",
      });
    }

    return NextResponse.json(
      {
        error:
          "Cloudinary is not fully configured (set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env).",
      },
      { status: 503 }
    );
  } catch (error) {
    console.error("[POST /api/upload] Error:", error);
    return NextResponse.json(
      { error: "Failed to upload media attachment" },
      { status: 500 }
    );
  }
}
