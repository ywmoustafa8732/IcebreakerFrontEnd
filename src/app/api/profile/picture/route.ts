import { NextResponse } from "next/server";
import { adminDb, adminStorage } from "@/lib/firebase-admin";

/**
 * POST /api/profile/picture
 * Upload profile picture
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

    console.log("[profile-picture] Uploading picture for user:", userId);

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Firebase Storage
    const bucket = adminStorage.bucket();
    const fileName = `profile-pictures/${userId}/${Date.now()}-${file.name}`;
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

    console.log("[profile-picture] File uploaded:", publicUrl);

    // Update user profile with picture URL
    // Use merge: true to preserve other profile fields
    const userDoc = await adminDb.collection("users").doc(userId).get();
    const existingProfile = userDoc.data()?.profile || {};
    
    await adminDb
      .collection("users")
      .doc(userId)
      .set(
        {
          profile: {
            ...existingProfile,
            profilePictureUrl: publicUrl,
            updatedAt: new Date().toISOString()
          }
        },
        { merge: true }
      );

    return NextResponse.json({
      success: true,
      url: publicUrl
    });
  } catch (error) {
    console.error("[profile-picture] Upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload picture", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/profile/picture
 * Delete profile picture
 */
export async function DELETE(request: Request) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    // Remove profile picture URL from user document
    // Get existing profile and remove just the picture field
    const userDoc = await adminDb.collection("users").doc(userId).get();
    const existingProfile = userDoc.data()?.profile || {};
    
    // Remove profilePictureUrl from profile
    const { profilePictureUrl, ...profileWithoutPicture } = existingProfile;
    
    await adminDb
      .collection("users")
      .doc(userId)
      .set(
        {
          profile: {
            ...profileWithoutPicture,
            updatedAt: new Date().toISOString()
          }
        },
        { merge: true }
      );

    // Note: We're not deleting the actual file from Storage
    // You could add that logic here if needed

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[profile-picture] Delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete picture", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

