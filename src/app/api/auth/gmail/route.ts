import { NextResponse } from "next/server";
import { google } from "googleapis";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

const GMAIL_CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const GMAIL_CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;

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

    if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET) {
      console.error("[gmail-auth] Missing Gmail OAuth credentials");
      return NextResponse.json(
        { error: "Gmail OAuth not configured. Please set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in .env.local" },
        { status: 500 }
      );
    }

    // Use environment variable first, then fallback to dynamic origin
    // NEVER use localhost as fallback - it will break in production
    const origin = new URL(request.url).origin;
    const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || process.env.GOOGLE_OAUTH_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;

    console.log("[gmail-auth] Using redirect URI:", GMAIL_REDIRECT_URI);
    console.log("[gmail-auth] Request origin:", origin);
    console.log("[gmail-auth] GMAIL_REDIRECT_URI env var:", process.env.GMAIL_REDIRECT_URI || "not set");

    const oauth2Client = new google.auth.OAuth2(
      GMAIL_CLIENT_ID,
      GMAIL_CLIENT_SECRET,
      GMAIL_REDIRECT_URI
    );

    // Generate authorization URL
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: ["https://www.googleapis.com/auth/gmail.send"],
      state: userId, // Pass userId in state to retrieve it in callback
      prompt: "select_account consent" // Force account selection and consent screen to get refresh token
    });

    // Extract redirect_uri from the auth URL for debugging
    const urlObj = new URL(authUrl);
    const redirectUriParam = decodeURIComponent(urlObj.searchParams.get("redirect_uri") || "");
    
    console.log("========================================");
    console.log("[gmail-auth] CRITICAL DEBUG INFO:");
    console.log("[gmail-auth] Request origin:", origin);
    console.log("[gmail-auth] GMAIL_REDIRECT_URI env var:", process.env.GMAIL_REDIRECT_URI || "NOT SET (using dynamic)");
    console.log("[gmail-auth] Using redirect URI:", GMAIL_REDIRECT_URI);
    console.log("[gmail-auth] Redirect URI in auth URL:", redirectUriParam);
    console.log("[gmail-auth] URIs match:", redirectUriParam === GMAIL_REDIRECT_URI);
    console.log("[gmail-auth] Generated auth URL for user:", userId);
    console.log("========================================");
    console.log("");
    console.log("⚠️  ADD THIS EXACT URI TO GOOGLE CLOUD CONSOLE:");
    console.log("   " + GMAIL_REDIRECT_URI);
    console.log("");

    return NextResponse.json({ 
      authUrl,
      debug: {
        redirectUri: GMAIL_REDIRECT_URI,
        origin,
        redirectUriInAuthUrl: redirectUriParam
      }
    });
  } catch (error) {
    console.error("[gmail-auth] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate auth URL" },
      { status: 500 }
    );
  }
}

