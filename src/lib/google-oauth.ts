import { google } from "googleapis";
import type { OAuth2Client } from "googleapis-common";

const scopes = [
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile"
];

export function getGoogleOAuthClient(): OAuth2Client {
  // Use GMAIL_CLIENT_ID as primary (used by Gmail routes), fallback to GOOGLE_OAUTH_CLIENT_ID
  const clientId = process.env.GMAIL_CLIENT_ID || process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GMAIL_CLIENT_SECRET || process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  // Use GMAIL_REDIRECT_URI as primary, fallback to GOOGLE_OAUTH_REDIRECT_URI
  const redirectUri = process.env.GMAIL_REDIRECT_URI || process.env.GOOGLE_OAUTH_REDIRECT_URI || "http://localhost:3000/api/auth/gmail/callback";

  if (!clientId || !clientSecret) {
    throw new Error("Missing Google OAuth environment variables. Please set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET (or GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET) in .env.local");
  }

  return new google.auth.OAuth2({
    clientId,
    clientSecret,
    redirectUri
  });
}

export function generateAuthUrl(): string {
  const client = getGoogleOAuthClient();

  return client.generateAuthUrl({
    access_type: "offline",
    scope: scopes,
    prompt: "consent"
  });
}

export async function getGmailClient(tokens: { access_token: string; refresh_token?: string }) {
  const client = getGoogleOAuthClient();
  client.setCredentials(tokens);
  return google.gmail({ version: "v1", auth: client });
}

export type GmailClient = Awaited<ReturnType<typeof getGmailClient>>;
