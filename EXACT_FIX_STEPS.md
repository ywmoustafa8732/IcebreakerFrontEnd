# EXACT Fix Steps for redirect_uri_mismatch

## 🔍 Your OAuth Client ID
From the error URL, your OAuth Client ID is:
```
401622148367-h6agi48l2du3ihrs1oj9u7jja45uemed.apps.googleusercontent.com
```

## ✅ STEP-BY-STEP FIX

### Step 1: Go to Google Cloud Console

1. Go to: https://console.cloud.google.com/
2. Navigate to: **APIs & Services** → **Credentials**
3. Find the OAuth 2.0 Client ID that matches: `401622148367-h6agi48l2du3ihrs1oj9u7jja45uemed`
4. **Click on it** to edit

### Step 2: Check Current Redirect URIs

Look at the **"Authorized redirect URIs"** section. You should see what's currently there.

### Step 3: Add the Missing URI

Since you're accessing via `www.icebreakerconnect.com`, you MUST have:

```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**Click "+ Add URI"** and add this EXACT URI (copy-paste to avoid typos):
```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

### Step 4: Complete List

Your **Authorized redirect URIs** should have ALL of these:

```
http://localhost:3000/api/auth/gmail/callback
https://icebreakerconnect.com/api/auth/gmail/callback
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**Remove any incorrect ones like:**
- ❌ `https://icebreakerconnect.com/api/auth/callback/google`
- ❌ Any other paths that don't end with `/api/auth/gmail/callback`

### Step 5: Save and Wait

1. Click **"Save"** at the bottom
2. **Wait 1-2 minutes** for Google to propagate the changes
3. Clear your browser cache or use incognito mode
4. Try connecting Gmail again

## 🎯 Why This Is Happening

Your app is being accessed via `www.icebreakerconnect.com`, so the code generates:
```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

But if this exact URI is NOT in Google Cloud Console, Google rejects it with `redirect_uri_mismatch`.

## ✅ Verification

After adding the URI and waiting 1-2 minutes:
1. Clear browser cache/cookies for `accounts.google.com`
2. Try connecting Gmail again
3. It should work!

## 🔧 If It Still Doesn't Work

After deploying the updated code, check Vercel logs. You'll see:

```
⚠️  ADD THIS EXACT URI TO GOOGLE CLOUD CONSOLE:
   https://www.icebreakerconnect.com/api/auth/gmail/callback
```

Copy that exact URI and make sure it's in Google Cloud Console.


