# Debug: redirect_uri_mismatch - Step by Step Fix

## 🔍 The Problem

You're getting `Error 400: redirect_uri_mismatch` even when trying different accounts. This means the redirect URI being sent to Google doesn't match what's in Google Cloud Console.

## 📋 Step-by-Step Debugging

### Step 1: Check Vercel Logs

When you try to connect Gmail, check your **Vercel logs** (or local terminal). You should see:

```
[gmail-auth] Using redirect URI: https://icebreakerconnect.com/api/auth/gmail/callback
[gmail-auth] Request origin: https://icebreakerconnect.com
[gmail-auth] Redirect URI in auth URL: https://icebreakerconnect.com/api/auth/gmail/callback
```

**Copy the exact redirect URI from the logs** - this is what your app is sending to Google.

### Step 2: Check Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to: **APIs & Services** → **Credentials**
3. Click on your **OAuth 2.0 Client ID**
4. Look at **Authorized redirect URIs**

**The redirect URI from Step 1 MUST be in this list EXACTLY** (case-sensitive, no trailing slashes).

### Step 3: Common Mismatches

**❌ Wrong:**
- `https://icebreakerconnect.com/api/auth/gmail/callback/` (trailing slash)
- `http://icebreakerconnect.com/api/auth/gmail/callback` (http instead of https)
- `https://www.icebreakerconnect.com/api/auth/gmail/callback` (www when accessing non-www)
- `https://icebreakerconnect.com/api/auth/callback/google` (wrong path)

**✅ Correct:**
- `https://icebreakerconnect.com/api/auth/gmail/callback` (exact match)
- `https://www.icebreakerconnect.com/api/auth/gmail/callback` (if accessing via www)
- `http://localhost:3000/api/auth/gmail/callback` (for local dev)

### Step 4: Fix the Mismatch

1. **If accessing from `https://icebreakerconnect.com`:**
   - Make sure `https://icebreakerconnect.com/api/auth/gmail/callback` is in Google Cloud Console
   - Make sure Vercel env var `GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback`

2. **If accessing from `https://www.icebreakerconnect.com`:**
   - Make sure `https://www.icebreakerconnect.com/api/auth/gmail/callback` is in Google Cloud Console
   - The code will automatically use the www version if that's what you're accessing

3. **If accessing from `http://localhost:3000`:**
   - Make sure `http://localhost:3000/api/auth/gmail/callback` is in Google Cloud Console
   - Make sure `.env.local` has `GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback`

### Step 5: Clear Browser Cache

After fixing Google Cloud Console:
1. Clear your browser cache and cookies for `accounts.google.com`
2. Or use an incognito/private window
3. Try connecting Gmail again

### Step 6: Verify After Fix

After updating Google Cloud Console:
1. **Wait 1-2 minutes** for changes to propagate
2. Try connecting Gmail again
3. Check Vercel logs to see the redirect URI being used
4. Verify it matches what's in Google Cloud Console

## 🎯 Quick Fix Checklist

- [ ] Checked Vercel logs for the exact redirect URI being sent
- [ ] Verified that exact URI is in Google Cloud Console (case-sensitive match)
- [ ] Removed any incorrect URIs from Google Cloud Console
- [ ] Set `GMAIL_REDIRECT_URI` in Vercel to match production domain
- [ ] Waited 1-2 minutes after saving in Google Cloud Console
- [ ] Cleared browser cache or used incognito mode
- [ ] Tried connecting Gmail again

## 🔧 If Still Not Working

If you've done all the above and it still doesn't work:

1. **Share the redirect URI from Vercel logs** - I can help verify it matches
2. **Share a screenshot of your Google Cloud Console redirect URIs** - I can check for mismatches
3. **Check if you're accessing via www or non-www** - Make sure both are in Google Cloud Console

The code now logs the exact redirect URI being sent, so we can pinpoint the exact mismatch.


