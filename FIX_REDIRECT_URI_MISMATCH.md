# Fix: Error 400: redirect_uri_mismatch

## Problem
Google OAuth is showing "Error 400: redirect_uri_mismatch" because the redirect URI used by your app doesn't match what's configured in Google Cloud Console.

## Solution

### Step 1: Check What Redirect URI Your App Is Using

The app logs will now show the redirect URI being used. Check your Vercel logs or local terminal when you try to connect Gmail. You should see:
```
[gmail-auth] Using redirect URI: https://icebreakerconnect.com/api/auth/gmail/callback
```

### Step 2: Add the Redirect URI to Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project
3. Navigate to: **APIs & Services** > **Credentials**
4. Click on your **OAuth 2.0 Client ID** (the one you're using for Gmail)
5. Under **Authorized redirect URIs**, add these EXACT URIs (case-sensitive, must match exactly):

   **For Production:**
   ```
   https://icebreakerconnect.com/api/auth/gmail/callback
   ```

   **For Local Development:**
   ```
   http://localhost:3000/api/auth/gmail/callback
   ```

6. Click **Save**

### Step 3: Verify Environment Variables in Vercel

Make sure these are set in Vercel (Settings > Environment Variables):

```
GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
```

**Important:** The redirect URI in the environment variable should match EXACTLY what's in Google Cloud Console.

### Step 4: Common Issues

1. **Trailing Slash:** 
   - ✅ Correct: `https://icebreakerconnect.com/api/auth/gmail/callback`
   - ❌ Wrong: `https://icebreakerconnect.com/api/auth/gmail/callback/`

2. **Protocol:**
   - ✅ Correct: `https://` for production
   - ❌ Wrong: `http://` for production (unless you're on localhost)

3. **Case Sensitivity:**
   - The URI is case-sensitive, so make sure it matches exactly

4. **Multiple Redirect URIs:**
   - You can add multiple redirect URIs in Google Cloud Console (one for production, one for local dev)

### Step 5: Test Again

After updating Google Cloud Console:
1. Wait 1-2 minutes for changes to propagate
2. Try connecting Gmail again
3. Check the logs to see what redirect URI is being used

## Debugging

If it still doesn't work:

1. **Check the logs** - The app now logs the redirect URI being used
2. **Verify in Google Cloud Console** - Make sure the URI matches exactly (copy-paste to avoid typos)
3. **Check Vercel environment variables** - Make sure `GMAIL_REDIRECT_URI` is set correctly
4. **Clear browser cache** - Sometimes OAuth errors are cached

## Quick Fix Checklist

- [ ] Added `https://icebreakerconnect.com/api/auth/gmail/callback` to Google Cloud Console
- [ ] Added `http://localhost:3000/api/auth/gmail/callback` to Google Cloud Console (for local dev)
- [ ] Set `GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback` in Vercel
- [ ] Waited 1-2 minutes after saving in Google Cloud Console
- [ ] Checked logs to verify the redirect URI being used matches what's in Google Cloud Console


