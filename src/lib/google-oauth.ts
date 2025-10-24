import { google } from "googleapis";
import type { OAuth2Client } from "googleapis-common";

const scopes = [
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile"
];

export function getGoogleOAuthClient(): OAuth2Client {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error("Missing Google OAuth environment variables");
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
