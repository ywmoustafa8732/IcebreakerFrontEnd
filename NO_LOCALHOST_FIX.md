# ✅ Removed All Localhost Hardcoding from OAuth Code

## Changes Made

### 1. **`src/lib/google-oauth.ts`**
- ❌ **Removed:** Hardcoded `"http://localhost:3000/api/auth/gmail/callback"` fallback
- ✅ **Now:** Uses `process.env.GMAIL_REDIRECT_URI` or `process.env.GOOGLE_OAUTH_REDIRECT_URI` first
- ✅ **Fallback:** Uses dynamic origin (from request) if env vars not set
- ✅ **Error:** Throws error if neither env var nor origin is available (no localhost fallback)

### 2. **`src/app/api/auth/gmail/route.ts`**
- ✅ **Now:** Uses `process.env.GMAIL_REDIRECT_URI` or `process.env.GOOGLE_OAUTH_REDIRECT_URI` first
- ✅ **Fallback:** Uses dynamic origin from request
- ❌ **Removed:** No localhost hardcoding

### 3. **`src/app/api/auth/gmail/callback/route.ts`**
- ✅ **Now:** Uses `process.env.GMAIL_REDIRECT_URI` or `process.env.GOOGLE_OAUTH_REDIRECT_URI` first
- ✅ **Fallback:** Uses dynamic origin from request
- ❌ **Removed:** No localhost hardcoding

### 4. **`src/app/api/runs/[runId]/send/route.ts`**
- ✅ **Now:** Uses `process.env.GMAIL_REDIRECT_URI` or `process.env.GOOGLE_OAUTH_REDIRECT_URI` first
- ✅ **Fallback:** Uses dynamic origin from request
- ❌ **Removed:** No localhost hardcoding

## Environment Variable Priority

The code now follows this priority order:

1. **`GMAIL_REDIRECT_URI`** (primary)
2. **`GOOGLE_OAUTH_REDIRECT_URI`** (fallback)
3. **Dynamic origin** (from request URL) - only if env vars not set
4. **Error** - if none of the above are available

## Required Environment Variables

### For Production (Vercel):
```env
GMAIL_REDIRECT_URI=https://www.icebreakerconnect.com/api/auth/gmail/callback
# OR
GOOGLE_OAUTH_REDIRECT_URI=https://www.icebreakerconnect.com/api/auth/gmail/callback
```

### For Local Development (.env.local):
```env
GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
# OR
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
```

## Important Notes

- ✅ **No localhost hardcoding** - The code will never use localhost unless explicitly set in env vars
- ✅ **Production-safe** - If env vars are set correctly, it will always use them
- ✅ **Dynamic fallback** - If env vars aren't set, it uses the request origin (works for production)
- ⚠️ **Local development** - You MUST set `GMAIL_REDIRECT_URI` in `.env.local` for localhost to work

## Verification

To verify the redirect URI being used:

1. **Check Vercel logs** when connecting Gmail - look for:
   ```
   [gmail-auth] Using redirect URI: https://www.icebreakerconnect.com/api/auth/gmail/callback
   ```

2. **Use debug endpoint** (after deploying):
   ```
   https://www.icebreakerconnect.com/api/auth/gmail/debug
   ```

3. **Verify in Google Cloud Console** - The URI from logs/debug must match exactly what's in "Authorized redirect URIs"


