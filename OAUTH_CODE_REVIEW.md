# 🔍 Google OAuth Code - All Redirect URI Locations

## 📍 **PRIMARY OAuth Initialization (Where Auth URL is Generated)**

### File: `src/app/api/auth/gmail/route.ts`
**Lines 39-43** - This is where the OAuth client is created and the auth URL is generated:

```typescript
const oauth2Client = new google.auth.OAuth2(
  GMAIL_CLIENT_ID,
  GMAIL_CLIENT_SECRET,
  GMAIL_REDIRECT_URI  // ← THIS IS THE REDIRECT URI
);
```

**Line 33** - How `GMAIL_REDIRECT_URI` is determined:
```typescript
const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || process.env.GOOGLE_OAUTH_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;
```

**Priority Order:**
1. `process.env.GMAIL_REDIRECT_URI` (PRIMARY)
2. `process.env.GOOGLE_OAUTH_REDIRECT_URI` (FALLBACK)
3. `${origin}/api/auth/gmail/callback` (DYNAMIC - only if env vars not set)

---

## 📍 **Callback Handler (Where Tokens are Exchanged)**

### File: `src/app/api/auth/gmail/callback/route.ts`
**Lines 50-54** - OAuth client for token exchange:

```typescript
const oauth2Client = new google.auth.OAuth2(
  GMAIL_CLIENT_ID,
  GMAIL_CLIENT_SECRET,
  GMAIL_REDIRECT_URI  // ← MUST MATCH THE ONE USED IN AUTH
);
```

**Line 44** - Same priority order:
```typescript
const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || process.env.GOOGLE_OAUTH_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;
```

---

## 📍 **Email Sending (Token Refresh)**

### File: `src/app/api/runs/[runId]/send/route.ts`
**Lines 107-111** - OAuth client for refreshing tokens:

```typescript
const oauth2Client = new google.auth.OAuth2(
  GMAIL_CLIENT_ID,
  GMAIL_CLIENT_SECRET,
  GMAIL_REDIRECT_URI  // ← Used for token refresh
);
```

**Line 105** - Same priority order:
```typescript
const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || process.env.GOOGLE_OAUTH_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;
```

---

## 📍 **Helper Function (Not Currently Used in Main Flow)**

### File: `src/lib/google-oauth.ts`
**Lines 35-39** - Helper function:

```typescript
return new google.auth.OAuth2({
  clientId,
  clientSecret,
  redirectUri  // ← From env vars or dynamic origin
});
```

**Lines 19-28** - Logic:
```typescript
let redirectUri = process.env.GMAIL_REDIRECT_URI || process.env.GOOGLE_OAUTH_REDIRECT_URI;

if (!redirectUri) {
  if (origin) {
    redirectUri = `${origin}/api/auth/gmail/callback`;
  } else {
    throw new Error("Missing Gmail redirect URI...");
  }
}
```

---

## ⚠️ **CRITICAL CHECKS**

### 1. **Environment Variable Names in Vercel**

Your code expects **EXACTLY** these names:
- ✅ `GMAIL_REDIRECT_URI` (primary)
- ✅ `GOOGLE_OAUTH_REDIRECT_URI` (fallback)

**Common mistakes:**
- ❌ `GMAIL_REDIRECT_URL` (wrong - should be URI not URL)
- ❌ `GOOGLE_OAUTH_REDIRECT_URL` (wrong - should be URI not URL)
- ❌ `GMAIL_REDIRECT_URI` with extra space or typo

### 2. **Environment Variable Value in Vercel**

Must be **EXACTLY**:
```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**Common mistakes:**
- ❌ `https://icebreakerconnect.com/api/auth/gmail/callback` (missing www)
- ❌ `https://www.icebreakerconnect.com/api/auth/gmail/callback/` (trailing slash)
- ❌ `http://www.icebreakerconnect.com/api/auth/gmail/callback` (http instead of https)

### 3. **Redeploy After Env Changes**

⚠️ **IMPORTANT:** Changing env vars in Vercel does NOTHING until you:
1. Go to Vercel Dashboard
2. Click "Redeploy" on your latest deployment
3. OR trigger a new deployment (push to GitHub)

### 4. **Check Vercel Logs**

After redeploying, check Vercel logs for:
```
[gmail-auth] Using redirect URI: https://www.icebreakerconnect.com/api/auth/gmail/callback
```

If you see `localhost` in the logs → env var is not set or wrong name.

---

## 🎯 **What to Check Right Now**

1. **Vercel Environment Variables:**
   - Go to: Vercel Dashboard → Your Project → Settings → Environment Variables
   - Verify: `GMAIL_REDIRECT_URI` exists
   - Value: `https://www.icebreakerconnect.com/api/auth/gmail/callback`
   - **NO trailing slash, NO typos**

2. **Redeploy:**
   - Go to: Vercel Dashboard → Your Project → Deployments
   - Click "Redeploy" on the latest deployment
   - Wait for build to complete

3. **Check Logs:**
   - After redeploy, try connecting Gmail
   - Check Vercel Function Logs
   - Look for: `[gmail-auth] Using redirect URI:`
   - Should show: `https://www.icebreakerconnect.com/api/auth/gmail/callback`

4. **Google Cloud Console:**
   - Verify this EXACT URI is in "Authorized redirect URIs":
   - `https://www.icebreakerconnect.com/api/auth/gmail/callback`


