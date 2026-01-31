import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export async function POST(request: Request) {
  try {
    const { userId, email, acceptedAt } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Store terms acceptance in Firestore
    await adminDb.collection("users").doc(userId).set(
      {
        email: email || null,
        termsAccepted: true,
        termsAcceptedAt: acceptedAt || new Date().toISOString(),
        privacyPolicyAccepted: true,
        privacyPolicyAcceptedAt: acceptedAt || new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      },
      { merge: true }
    );

    console.log(`[accept-terms] ✓ User ${userId} accepted terms at ${acceptedAt}`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[accept-terms] Error:", error);
    return NextResponse.json(
      { error: "Failed to record terms acceptance" },
      { status: 500 }
    );
  }
}


