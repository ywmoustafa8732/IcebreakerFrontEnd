# Final Environment Variables Setup

## ✅ Code Status: NO CHANGES NEEDED

The code is already set up correctly! It dynamically uses the request origin, so it will work for both `icebreakerconnect.com` and `www.icebreakerconnect.com` automatically.

## 📋 What You Need to Do

### 1. Google Cloud Console (REQUIRED)

Add these **Authorized redirect URIs** in Google Cloud Console:

```
https://icebreakerconnect.com/api/auth/gmail/callback
https://www.icebreakerconnect.com/api/auth/gmail/callback
http://localhost:3000/api/auth/gmail/callback
```

**Steps:**
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. APIs & Services → Credentials
3. Click your OAuth 2.0 Client ID
4. Under "Authorized redirect URIs", add all 3 URIs above
5. Click Save
6. Wait 1-2 minutes

### 2. Vercel Environment Variables (Production)

In Vercel → Settings → Environment Variables, set:

```bash
NEXT_PUBLIC_APP_URL=https://icebreakerconnect.com
GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
GOOGLE_OAUTH_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
```

**Note:** The code will automatically use the request origin, so even if you set `GMAIL_REDIRECT_URI`, it will use the actual domain the user is accessing from (www or non-www).

### 3. Local Development (.env.local)

For local development, your `.env.local` should have:

```bash
# For local development
GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback

# Optional: App URL (defaults to localhost:3000 if not set)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 🔍 How It Works

The code automatically detects the origin:

```typescript
const origin = new URL(request.url).origin;
const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;
```

This means:
- If accessed via `https://icebreakerconnect.com` → uses `https://icebreakerconnect.com/api/auth/gmail/callback`
- If accessed via `https://www.icebreakerconnect.com` → uses `https://www.icebreakerconnect.com/api/auth/gmail/callback`
- If accessed via `http://localhost:3000` → uses `http://localhost:3000/api/auth/gmail/callback`

**As long as all three redirect URIs are in Google Cloud Console, it will work!**

## ✅ Checklist

- [ ] Added all 3 redirect URIs to Google Cloud Console
- [ ] Set `GMAIL_REDIRECT_URI` in Vercel (optional, but recommended)
- [ ] Set `GMAIL_REDIRECT_URI` in `.env.local` for local dev
- [ ] Waited 1-2 minutes after saving in Google Cloud Console
- [ ] Tested Gmail connection

## 🚨 Important Notes

1. **No code changes needed** - The code already handles everything dynamically
2. **Google Cloud Console is the most important** - All redirect URIs must be added there
3. **Environment variables are optional** - The code will work without them (using dynamic origin), but setting them is recommended for clarity
4. **Both www and non-www must be in Google Cloud Console** - Even if your domain redirects one to the other, Google OAuth needs both


