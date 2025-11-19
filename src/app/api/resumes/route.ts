import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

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

// Save user's resume data
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, resumeText, fileUrl, fileName, name, email, analyzedData } = body;

    if (!userId || !resumeText) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const resumeDoc = {
      userId,
      resumeText,
      fileUrl: fileUrl || "",
      fileName: fileName || "resume.pdf",
      name: name || "",
      email: email || "",
      analyzedData: analyzedData || {},
      uploadedAt: new Date().toISOString(),
      lastUsed: new Date().toISOString()
    };

    const docRef = await adminDb
      .collection("users")
      .doc(userId)
      .collection("resumes")
      .add(resumeDoc);

    console.log("[resumes] Saved resume for user:", userId, "doc:", docRef.id);

    return NextResponse.json({
      success: true,
      resumeId: docRef.id,
      resume: { id: docRef.id, ...resumeDoc }
    });
  } catch (error) {
    console.error("[resumes] POST failed:", error);
    return NextResponse.json(
      { error: "Failed to save resume", details: error instanceof Error ? error.message : String(error) },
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

