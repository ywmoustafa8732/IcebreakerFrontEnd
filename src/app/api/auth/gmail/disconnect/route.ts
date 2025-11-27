import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    // Remove Gmail tokens from Firestore
    // Use set with merge to handle case where document might not exist
    await adminDb
      .collection("users")
      .doc(userId)
      .set({
        gmailTokens: null,
        gmailConnectedAt: null
      }, { merge: true });

    console.log(`[gmail-disconnect] ✓ Disconnected Gmail for user: ${userId}`);

    return NextResponse.json({ 
      success: true,
      message: "Gmail disconnected successfully"
    });
  } catch (error) {
    console.error("[gmail-disconnect] Error:", error);
    return NextResponse.json(
      { error: "Failed to disconnect Gmail" },
      { status: 500 }
    );
  }
}
