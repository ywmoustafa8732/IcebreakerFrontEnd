import { NextResponse } from "next/server";
import { google } from "googleapis";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

const GMAIL_CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const GMAIL_CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;
const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || "http://localhost:3000/api/auth/gmail/callback";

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
      prompt: "consent" // Force consent screen to get refresh token
    });

    console.log("[gmail-auth] Generated auth URL for user:", userId);

    return NextResponse.json({ authUrl });
  } catch (error) {
    console.error("[gmail-auth] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate auth URL" },
      { status: 500 }
    );
  }
}

