import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const origin = new URL(request.url).origin;
    const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;
    
    return NextResponse.json({
      message: "Gmail OAuth Debug Info",
      requestOrigin: origin,
      gmailRedirectUriEnvVar: process.env.GMAIL_REDIRECT_URI || "NOT SET (will use dynamic)",
      calculatedRedirectUri: GMAIL_REDIRECT_URI,
      instructions: {
        step1: "Copy the 'calculatedRedirectUri' value below",
        step2: "Go to Google Cloud Console → OAuth 2.0 Client ID",
        step3: "Add that EXACT URI to 'Authorized redirect URIs'",
        step4: "Save and wait 1-2 minutes"
      },
      allPossibleUris: [
        "https://icebreakerconnect.com/api/auth/gmail/callback",
        "https://www.icebreakerconnect.com/api/auth/gmail/callback"
      ],
      note: "For local development, set GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback in .env.local"
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to get debug info" },
      { status: 500 }
    );
  }
}

