import { NextResponse } from "next/server";
import { google } from "googleapis";
import { adminDb } from "@/lib/firebase-admin";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

const GMAIL_CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const GMAIL_CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const state = searchParams.get("state"); // This is the userId
    const error = searchParams.get("error");

    if (error) {
      console.error("[gmail-callback] OAuth error:", error);
      const origin = new URL(request.url).origin;
      return NextResponse.redirect(`${origin}/settings?gmailError=1`);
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
      const origin = new URL(request.url).origin;
      return NextResponse.redirect(`${origin}/settings?gmailError=1`);
    }

    // Use environment variable first, then fallback to dynamic origin
    // NEVER use localhost as fallback - it will break in production
    const origin = new URL(request.url).origin;
    const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || process.env.GOOGLE_OAUTH_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;

    console.log("[gmail-callback] Using redirect URI:", GMAIL_REDIRECT_URI);
    console.log("[gmail-callback] Request origin:", origin);
    console.log("[gmail-callback] GMAIL_REDIRECT_URI env var:", process.env.GMAIL_REDIRECT_URI || "not set");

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

    // Redirect back to settings page with success message
    const origin = new URL(request.url).origin;
    return NextResponse.redirect(`${origin}/settings?gmailSuccess=1`);
  } catch (error) {
    console.error("[gmail-callback] Error:", error);
    const origin = new URL(request.url).origin;
    return NextResponse.redirect(`${origin}/settings?gmailError=1`);
  }
}

