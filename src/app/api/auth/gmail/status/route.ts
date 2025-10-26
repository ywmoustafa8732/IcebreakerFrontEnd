import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    // Check if user has Gmail tokens in Firestore
    const userDoc = await adminDb
      .collection("users")
      .doc(userId)
      .get();

    const userData = userDoc.data();
    const gmailTokens = userData?.gmailTokens;

    const connected = !!(gmailTokens && gmailTokens.access_token);

    console.log(`[gmail-status] User ${userId} Gmail connection:`, connected);

    return NextResponse.json({ 
      connected,
      connectedAt: userData?.gmailConnectedAt || null
    });
  } catch (error) {
    console.error("[gmail-status] Error:", error);
    return NextResponse.json(
      { error: "Failed to check Gmail status" },
      { status: 500 }
    );
  }
}

