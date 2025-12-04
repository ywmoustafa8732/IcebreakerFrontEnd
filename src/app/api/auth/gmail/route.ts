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

    // ============ DIAGNOSTIC LOGGING START ============
    console.log("\n");
    console.log("╔══════════════════════════════════════════════════════════════╗");
    console.log("║           GMAIL OAUTH DIAGNOSTIC REPORT                      ║");
    console.log("╚══════════════════════════════════════════════════════════════╝");
    console.log("");
    
    // Log all relevant environment variables
    console.log("📋 ENVIRONMENT VARIABLES:");
    console.log("   GMAIL_REDIRECT_URI:", process.env.GMAIL_REDIRECT_URI || "❌ NOT SET");
    console.log("   GOOGLE_OAUTH_REDIRECT_URI:", process.env.GOOGLE_OAUTH_REDIRECT_URI || "❌ NOT SET");
    console.log("   GMAIL_CLIENT_ID:", GMAIL_CLIENT_ID ? `✅ SET (${GMAIL_CLIENT_ID.substring(0, 20)}...)` : "❌ NOT SET");
    console.log("   GMAIL_CLIENT_SECRET:", GMAIL_CLIENT_SECRET ? "✅ SET (hidden)" : "❌ NOT SET");
    console.log("   NODE_ENV:", process.env.NODE_ENV || "not set");
    console.log("   VERCEL_ENV:", process.env.VERCEL_ENV || "not set (not on Vercel)");
    console.log("   VERCEL_URL:", process.env.VERCEL_URL || "not set");
    console.log("");

    // Log request details
    const requestUrl = new URL(request.url);
    console.log("🌐 REQUEST DETAILS:");
    console.log("   Full URL:", request.url);
    console.log("   Origin:", requestUrl.origin);
    console.log("   Host:", requestUrl.host);
    console.log("   Protocol:", requestUrl.protocol);
    console.log("   Pathname:", requestUrl.pathname);
    console.log("");

    // Log headers
    const headers = Object.fromEntries(request.headers.entries());
    console.log("📨 REQUEST HEADERS:");
    console.log("   Host:", headers.host || "not set");
    console.log("   X-Forwarded-Host:", headers["x-forwarded-host"] || "not set");
    console.log("   X-Forwarded-Proto:", headers["x-forwarded-proto"] || "not set");
    console.log("   Origin:", headers.origin || "not set");
    console.log("   Referer:", headers.referer || "not set");
    console.log("");
    // ============ DIAGNOSTIC LOGGING END ============

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET) {
      console.error("[gmail-auth] ❌ Missing Gmail OAuth credentials");
      return NextResponse.json(
        { error: "Gmail OAuth not configured. Please set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in .env.local" },
        { status: 500 }
      );
    }

    // Use environment variable first, then fallback to dynamic origin
    const origin = requestUrl.origin;
    
    // Determine which redirect URI source is being used
    let redirectUriSource = "DYNAMIC (from request origin)";
    let GMAIL_REDIRECT_URI: string;
    
    if (process.env.GMAIL_REDIRECT_URI) {
      GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI;
      redirectUriSource = "GMAIL_REDIRECT_URI env var";
    } else if (process.env.GOOGLE_OAUTH_REDIRECT_URI) {
      GMAIL_REDIRECT_URI = process.env.GOOGLE_OAUTH_REDIRECT_URI;
      redirectUriSource = "GOOGLE_OAUTH_REDIRECT_URI env var";
    } else {
      GMAIL_REDIRECT_URI = `${origin}/api/auth/gmail/callback`;
      redirectUriSource = "DYNAMIC (constructed from request origin)";
    }

    console.log("🔗 REDIRECT URI RESOLUTION:");
    console.log("   Source:", redirectUriSource);
    console.log("   Final Value:", GMAIL_REDIRECT_URI);
    console.log("");

    const oauth2Client = new google.auth.OAuth2(
      GMAIL_CLIENT_ID,
      GMAIL_CLIENT_SECRET,
      GMAIL_REDIRECT_URI
    );

    // Generate authorization URL
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: ["https://www.googleapis.com/auth/gmail.send"],
      state: userId,
      prompt: "select_account consent"
    });

    // Extract and analyze the generated auth URL
    const urlObj = new URL(authUrl);
    const redirectUriParam = decodeURIComponent(urlObj.searchParams.get("redirect_uri") || "");
    const clientIdParam = urlObj.searchParams.get("client_id") || "";
    
    console.log("🔍 GENERATED AUTH URL ANALYSIS:");
    console.log("   redirect_uri in URL:", redirectUriParam);
    console.log("   client_id in URL:", clientIdParam.substring(0, 30) + "...");
    console.log("   scope:", decodeURIComponent(urlObj.searchParams.get("scope") || ""));
    console.log("   state (userId):", urlObj.searchParams.get("state"));
    console.log("");

    // Validation checks
    console.log("✅ VALIDATION CHECKS:");
    const urisMatch = redirectUriParam === GMAIL_REDIRECT_URI;
    console.log("   Redirect URIs match:", urisMatch ? "✅ YES" : "❌ NO - MISMATCH!");
    
    // Check for common issues
    const hasWww = GMAIL_REDIRECT_URI.includes("www.");
    const hasHttps = GMAIL_REDIRECT_URI.startsWith("https://");
    const hasTrailingSlash = GMAIL_REDIRECT_URI.endsWith("/");
    const isLocalhost = GMAIL_REDIRECT_URI.includes("localhost");
    
    console.log("   Has 'www.':", hasWww ? "YES" : "NO");
    console.log("   Uses HTTPS:", hasHttps ? "✅ YES" : isLocalhost ? "⚠️ NO (localhost OK)" : "❌ NO - PROBLEM!");
    console.log("   Has trailing slash:", hasTrailingSlash ? "❌ YES - REMOVE IT!" : "✅ NO");
    console.log("   Is localhost:", isLocalhost ? "YES (dev mode)" : "NO (production)");
    console.log("");

    // Final instructions
    console.log("╔══════════════════════════════════════════════════════════════╗");
    console.log("║  ⚠️  ADD THIS EXACT URI TO GOOGLE CLOUD CONSOLE:             ║");
    console.log("╚══════════════════════════════════════════════════════════════╝");
    console.log("");
    console.log("   👉 " + GMAIL_REDIRECT_URI);
    console.log("");
    console.log("   Make sure there are NO differences in:");
    console.log("   - http vs https");
    console.log("   - www vs non-www");
    console.log("   - trailing slash");
    console.log("   - exact path spelling");
    console.log("");
    console.log("════════════════════════════════════════════════════════════════");
    console.log("\n");

    return NextResponse.json({ 
      authUrl,
      debug: {
        redirectUri: GMAIL_REDIRECT_URI,
        redirectUriSource,
        origin,
        redirectUriInAuthUrl: redirectUriParam,
        urisMatch,
        clientId: clientIdParam.substring(0, 30) + "...",
        environment: {
          GMAIL_REDIRECT_URI: process.env.GMAIL_REDIRECT_URI || "NOT SET",
          GOOGLE_OAUTH_REDIRECT_URI: process.env.GOOGLE_OAUTH_REDIRECT_URI || "NOT SET",
          NODE_ENV: process.env.NODE_ENV || "not set",
          VERCEL_ENV: process.env.VERCEL_ENV || "not set"
        },
        validation: {
          hasWww,
          hasHttps,
          hasTrailingSlash,
          isLocalhost
        }
      }
    });
  } catch (error) {
    console.error("[gmail-auth] ❌ Error:", error);
    return NextResponse.json(
      { error: "Failed to generate auth URL" },
      { status: 500 }
    );
  }
}

