import { NextResponse } from "next/server";
import { adminStorage } from "@/lib/firebase-admin";

/**
 * POST /api/posts/upload-image
 * Upload image for a post (does not update profile picture)
 */
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const userId = formData.get("userId") as string;
    const file = formData.get("file") as File;

    if (!userId || !file) {
      return NextResponse.json(
        { error: "Missing userId or file" },
        { status: 400 }
      );
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Invalid file type", details: "Only image files are allowed" },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File too large", details: "Maximum file size is 5MB" },
        { status: 400 }
      );
    }

    console.log("[posts/upload-image] Uploading image for user:", userId);

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Firebase Storage in a posts folder
    const bucket = adminStorage.bucket();
    const fileName = `post-images/${userId}/${Date.now()}-${file.name}`;
    const fileRef = bucket.file(fileName);

    await fileRef.save(buffer, {
      metadata: {
        contentType: file.type,
      },
    });

    // Make file publicly accessible
    await fileRef.makePublic();

    // Get public URL
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`;

    console.log("[posts/upload-image] Image uploaded:", publicUrl);

    // Return URL without updating profile
    return NextResponse.json({
      success: true,
      url: publicUrl
    });
  } catch (error) {
    console.error("[posts/upload-image] Upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload image", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

