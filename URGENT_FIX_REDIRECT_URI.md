# URGENT: Fix redirect_uri_mismatch Error

## 🚨 The Problem

You're getting `Error 400: redirect_uri_mismatch` because the redirect URI being sent to Google doesn't match what's in Google Cloud Console.

## ✅ IMMEDIATE FIX

### Step 1: Check What Redirect URI Is Being Sent

After deploying the updated code, check your **Vercel logs** when you try to connect Gmail. You'll see:

```
⚠️  ADD THIS EXACT URI TO GOOGLE CLOUD CONSOLE:
   https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**Copy that exact URI.**

### Step 2: Add to Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to: **APIs & Services** → **Credentials**
3. Click on your **OAuth 2.0 Client ID**
4. Under **Authorized redirect URIs**, click **"+ Add URI"**
5. Paste the exact URI from Step 1
6. Click **Save**
7. **Wait 1-2 minutes** for changes to propagate

### Step 3: Complete List for Google Cloud Console

You MUST have ALL of these (case-sensitive, exact match):

```
http://localhost:3000/api/auth/gmail/callback
https://icebreakerconnect.com/api/auth/gmail/callback
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**Remove any incorrect URIs like:**
- ❌ `https://icebreakerconnect.com/api/auth/callback/google`
- ❌ Any other paths that don't end with `/api/auth/gmail/callback`

### Step 4: Clear Browser Cache

1. Clear cookies for `accounts.google.com`
2. Or use an **incognito/private window**
3. Try connecting Gmail again

## 🔍 How to Verify

After deploying the new code, when you click "Connect Gmail", check Vercel logs. You'll see:

```
========================================
[gmail-auth] CRITICAL DEBUG INFO:
[gmail-auth] Request origin: https://www.icebreakerconnect.com
[gmail-auth] Using redirect URI: https://www.icebreakerconnect.com/api/auth/gmail/callback
[gmail-auth] Redirect URI in auth URL: https://www.icebreakerconnect.com/api/auth/gmail/callback
========================================

⚠️  ADD THIS EXACT URI TO GOOGLE CLOUD CONSOLE:
   https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**That exact URI must be in Google Cloud Console.**

## ✅ Checklist

- [ ] Deployed the new code with enhanced logging
- [ ] Checked Vercel logs for the exact redirect URI
- [ ] Added that exact URI to Google Cloud Console
- [ ] Removed any incorrect URIs from Google Cloud Console
- [ ] Saved in Google Cloud Console
- [ ] Waited 1-2 minutes
- [ ] Cleared browser cache or used incognito mode
- [ ] Tried connecting Gmail again

## 🎯 Most Likely Issue

Since you're accessing via `www.icebreakerconnect.com`, you need:
```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

This must be in Google Cloud Console **exactly as shown** (no trailing slash, correct protocol, correct domain).


