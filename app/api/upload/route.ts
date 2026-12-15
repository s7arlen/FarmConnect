import { NextRequest, NextResponse } from "next/server";
import { getVerifiedSession } from "@/lib/session-server";
import {
  detectSafeImageFormat,
  uploadBufferToCloudinary,
} from "@/lib/cloudinary.server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
];

const ALLOWED_FOLDERS = [
  "farmconnect/products",
  "farmconnect/farms",
  "farmconnect/avatars",
];

export async function POST(request: NextRequest) {
  try {
    // CSRF origin check for multipart/form-data requests
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host) {
      try {
        if (new URL(origin).host !== host) {
          return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
      }
    }

    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to upload images." },
        { status: 401 }
      );
    }

    const clientIp = getClientIp(request.headers);
    const rateLimit = await checkRateLimit(`upload_${clientIp}_${session.userId}`, 15, 60 * 1000);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Upload rate limit exceeded. Please wait a moment." },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const requestedFolder = formData.get("folder") as string;
    const folder = ALLOWED_FOLDERS.includes(requestedFolder)
      ? requestedFolder
      : "farmconnect/products";

    if (!file) {
      return NextResponse.json({ error: "No image file provided" }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          error:
            "Invalid file format. Please upload a JPEG, PNG, WebP, GIF, or AVIF image.",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image file exceeds 10MB limit." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Inspect real file magic bytes on the server (blocks spoofed SVG/HTML/scripts)
    const detectedFormat = detectSafeImageFormat(buffer);
    if (!detectedFormat) {
      return NextResponse.json(
        {
          error:
            "Invalid or unsupported image file content. SVG and HTML uploads are not permitted.",
        },
        { status: 400 }
      );
    }

    // Namespace public_id by userId + random UUID so users cannot overwrite each other's files
    const uniquePublicId = `${session.userId}_${crypto.randomUUID()}`;
    const result = await uploadBufferToCloudinary(buffer, folder, uniquePublicId);

    return NextResponse.json({
      success: true,
      url: result.url,
      publicId: result.publicId,
      width: result.width,
      height: result.height,
      format: result.format,
    });
  } catch {
    console.error("Upload handler error");
    return NextResponse.json(
      { error: "Failed to upload image. Please try again." },
      { status: 500 }
    );
  }
}
