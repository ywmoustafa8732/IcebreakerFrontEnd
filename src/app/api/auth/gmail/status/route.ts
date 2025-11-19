import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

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

    // Check if tokens exist and have access_token
    // Even if expired, we consider it "connected" since we can refresh it
    const hasTokens = !!(gmailTokens && gmailTokens.access_token);
    const isExpired = hasTokens && gmailTokens.expiry_date && gmailTokens.expiry_date < Date.now();
    
    const connected = hasTokens; // Connected if tokens exist (even if expired, we can refresh)

    console.log(`[gmail-status] User ${userId} Gmail connection:`, connected, isExpired ? "(expired, but refreshable)" : "");

    return NextResponse.json({ 
      connected,
      expired: isExpired,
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

