# Gmail OAuth Final Setup - Code is Correct ✅

## ✅ Code Status: ALREADY CORRECT

Your code is **already using the correct redirect URI path**:
- ✅ `/api/auth/gmail/callback` (correct)
- ❌ NOT `/api/auth/callback/google` (old/incorrect)

**Files using correct path:**
- `src/app/api/auth/gmail/route.ts` - Line 32: `${origin}/api/auth/gmail/callback`
- `src/app/api/auth/gmail/callback/route.ts` - Line 43: `${origin}/api/auth/gmail/callback`
- `src/lib/google-oauth.ts` - Line 16: `http://localhost:3000/api/auth/gmail/callback`

## 🔧 What You Need to Fix: Environment Variables

### 1. Vercel Environment Variables (CRITICAL)

Go to **Vercel → Settings → Environment Variables** and set:

```bash
# Production URLs (for icebreakerconnect.com)
GMAIL_CLIENT_ID=your-client-id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
GOOGLE_OAUTH_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
NEXT_PUBLIC_APP_URL=https://icebreakerconnect.com
```

**Important:**
- Use `https://icebreakerconnect.com` (NOT `http://localhost:3000`)
- Use `/api/auth/gmail/callback` (NOT `/api/auth/callback/google`)
- Set for **Production** and **Preview** environments

### 2. Google Cloud Console (CRITICAL)

In **Google Cloud Console → OAuth 2.0 Client ID → Authorized redirect URIs**, you MUST have:

```
http://localhost:3000/api/auth/gmail/callback
https://icebreakerconnect.com/api/auth/gmail/callback
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**Remove any incorrect URIs like:**
- ❌ `https://icebreakerconnect.com/api/auth/callback/google`
- ❌ Any other paths that don't match `/api/auth/gmail/callback`

### 3. Local Development (.env.local)

For local development, your `.env.local` should have:

```bash
GMAIL_CLIENT_ID=your-client-id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## 🔍 How the Code Works

The code uses this logic:

```typescript
const origin = new URL(request.url).origin;
const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;
```

This means:
1. **If `GMAIL_REDIRECT_URI` env var is set** → Uses that value
2. **If env var is NOT set** → Uses `${origin}/api/auth/gmail/callback` (dynamic)

So:
- In **production**: If env var is set to `https://icebreakerconnect.com/api/auth/gmail/callback`, it uses that
- In **production**: If env var is NOT set, it uses `https://icebreakerconnect.com/api/auth/gmail/callback` (from request origin)
- In **local dev**: If env var is NOT set, it uses `http://localhost:3000/api/auth/gmail/callback` (from request origin)

## ✅ Verification Checklist

- [ ] Code uses `/api/auth/gmail/callback` ✅ (already correct)
- [ ] Vercel has `GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback`
- [ ] Google Cloud Console has all 3 redirect URIs listed above
- [ ] No incorrect URIs in Google Cloud Console (like `/api/auth/callback/google`)
- [ ] Redeployed Vercel after setting environment variables
- [ ] Waited 1-2 minutes after updating Google Cloud Console

## 🐛 If Still Getting "Gmail Not Connected" After Connecting

If a user successfully connects Gmail but still sees "Gmail not connected" when trying to send:

1. **Check Vercel logs** for the `/api/auth/gmail/callback` endpoint
2. **Verify tokens are being saved** - Check Firestore: `users/{userId}/gmailTokens`
3. **Check the status endpoint** - `/api/auth/gmail/status?userId={userId}` should return `{ connected: true }`

The code should work once:
- Environment variables are set correctly in Vercel
- All redirect URIs are in Google Cloud Console
- User successfully completes OAuth flow (tokens saved to Firestore)


