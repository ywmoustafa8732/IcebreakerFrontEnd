import { NextResponse } from "next/server";

import { adminDb, adminStorage } from "@/lib/firebase-admin";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

// Get user's cached resume
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    console.log("[resumes] GET request for userId:", userId);

    if (!userId) {
      console.error("[resumes] Missing userId parameter");
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    // Get the most recent resume for this user
    console.log("[resumes] Querying Firestore: users/" + userId + "/resumes");
    const snapshot = await adminDb
      .collection("users")
      .doc(userId)
      .collection("resumes")
      .orderBy("uploadedAt", "desc")
      .limit(1)
      .get();

    console.log("[resumes] Query result: snapshot.empty =", snapshot.empty, "size =", snapshot.size);

    if (snapshot.empty) {
      console.log("[resumes] No cached resume found for user:", userId);
      return NextResponse.json({ hasResume: false });
    }

    const resumeDoc = snapshot.docs[0];
    const resumeData = resumeDoc.data();

    console.log("[resumes] ✓ Found cached resume:", resumeDoc.id, "for user:", userId);

    return NextResponse.json({
      hasResume: true,
      resume: {
        id: resumeDoc.id,
        ...resumeData
      }
    });
  } catch (error) {
    console.error("[resumes] GET failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch resume", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

// Save user's resume data - deletes all old resumes and keeps only the new one
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, resumeText, fileUrl, fileName, name, email, analyzedData } = body;

    if (!userId || !resumeText) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Get current timestamp to ensure this is the most recent resume
    const now = new Date().toISOString();

    // FIRST: Delete all old resumes for this user
    console.log("[resumes] Deleting all old resumes for user:", userId);
    const oldResumesSnapshot = await adminDb
      .collection("users")
      .doc(userId)
      .collection("resumes")
      .get();

    const deletePromises = oldResumesSnapshot.docs.map(async (doc) => {
      const oldResumeData = doc.data();
      console.log("[resumes] Deleting old resume:", doc.id, "fileUrl:", oldResumeData.fileUrl);
      
      // Delete the old resume document
      await doc.ref.delete();
      
      // Try to delete the old file from Storage if fileUrl exists
      if (oldResumeData.fileUrl) {
        try {
          // Extract the file path from the download URL
          // URL format: https://firebasestorage.googleapis.com/v0/b/BUCKET/o/path%2Fto%2Ffile
          const urlMatch = oldResumeData.fileUrl.match(/\/o\/(.+)\?/);
          if (urlMatch) {
            const filePath = decodeURIComponent(urlMatch[1]);
            const bucket = adminStorage.bucket();
            const file = bucket.file(filePath);
            await file.delete().catch((err) => {
              console.log("[resumes] Could not delete old file from Storage (may not exist):", filePath, err.message);
            });
            console.log("[resumes] ✓ Deleted old file from Storage:", filePath);
          }
        } catch (storageError) {
          console.log("[resumes] Error deleting old file from Storage (non-critical):", storageError);
          // Don't fail the whole operation if Storage delete fails
        }
      }
    });

    await Promise.all(deletePromises);
    console.log("[resumes] ✓ Deleted", oldResumesSnapshot.docs.length, "old resume(s)");

    // SECOND: Save the new resume
    const resumeDoc = {
      userId,
      resumeText,
      fileUrl: fileUrl || "",
      fileName: fileName || "resume.pdf",
      name: name || "",
      email: email || "", // Store user's email with the resume
      analyzedData: analyzedData || {},
      uploadedAt: now, // Always use current timestamp to ensure it's the most recent
      lastUsed: now
    };

    const docRef = await adminDb
      .collection("users")
      .doc(userId)
      .collection("resumes")
      .add(resumeDoc);

    console.log("[resumes] ✓ Saved new resume for user:", userId, "email:", email || "not provided", "doc:", docRef.id, "uploadedAt:", now);

    // Always return success if we got here (document was created)
    return NextResponse.json({
      success: true,
      resumeId: docRef.id,
      resume: { id: docRef.id, ...resumeDoc }
    });
  } catch (error) {
    console.error("[resumes] POST failed:", error);
    return NextResponse.json(
      { 
        error: "Failed to save resume", 
        details: error instanceof Error ? error.message : String(error),
        success: false
      },
      { status: 500 }
    );
  }
}

// Update last used timestamp
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { userId, resumeId } = body;

    if (!userId || !resumeId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    await adminDb
      .collection("users")
      .doc(userId)
      .collection("resumes")
      .doc(resumeId)
      .update({
        lastUsed: new Date().toISOString()
      });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[resumes] PATCH failed:", error);
    return NextResponse.json(
      { error: "Failed to update resume", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}

