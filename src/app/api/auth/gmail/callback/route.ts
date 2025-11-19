import { NextResponse } from "next/server";
import { google } from "googleapis";
import { adminDb } from "@/lib/firebase-admin";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

const GMAIL_CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const GMAIL_CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;
const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || "http://localhost:3000/api/auth/gmail/callback";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state"); // This is the userId
    const error = searchParams.get("error");

    if (error) {
      console.error("[gmail-callback] OAuth error:", error);
      return NextResponse.redirect(
        new URL(`/drafts?error=Gmail authorization failed`, request.url)
      );
    }

    if (!code || !state) {
      return NextResponse.json(
        { error: "Missing code or state" },
        { status: 400 }
      );
    }

    const userId = state;

    console.log("[gmail-callback] Processing OAuth callback for user:", userId);

    if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET) {
      console.error("[gmail-callback] Missing Gmail OAuth credentials");
      return NextResponse.redirect(
        new URL(`/drafts?error=Gmail OAuth not configured`, request.url)
      );
    }

    const oauth2Client = new google.auth.OAuth2(
      GMAIL_CLIENT_ID,
      GMAIL_CLIENT_SECRET,
      GMAIL_REDIRECT_URI
    );

    // Exchange code for tokens
    const { tokens } = await oauth2Client.getToken(code);

    console.log("[gmail-callback] ✓ Obtained tokens for user:", userId);

    // Store tokens in Firestore
    await adminDb
      .collection("users")
      .doc(userId)
      .set(
        {
          gmailTokens: tokens,
          gmailConnectedAt: new Date().toISOString()
        },
        { merge: true }
      );

    console.log("[gmail-callback] ✓ Tokens saved to Firestore");

    // Redirect back to drafts page with success message
    return NextResponse.redirect(
      new URL("/?gmailSuccess=1", request.url)
    );
  } catch (error) {
    console.error("[gmail-callback] Error:", error);
    return NextResponse.redirect(
      new URL("/?gmailError=1", request.url)
    );
  }
}

