# Fix: redirect_uri_mismatch Error

## 🚨 Problem Found

In your Google Cloud Console, you have an **incorrect redirect URI**:

❌ **WRONG:** `https://icebreakerconnect.com/api/auth/callback/google`

This should be removed! The correct path is `/api/auth/gmail/callback`, not `/api/auth/callback/google`.

## ✅ Correct Configuration

Your Google Cloud Console should have **ONLY** these redirect URIs:

1. ✅ `http://localhost:3000/api/auth/gmail/callback`
2. ✅ `https://icebreakerconnect.com/api/auth/gmail/callback`
3. ✅ `https://www.icebreakerconnect.com/api/auth/gmail/callback`

## 🔧 Steps to Fix

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to: **APIs & Services** → **Credentials**
3. Click on your **OAuth 2.0 Client ID**
4. Under **Authorized redirect URIs**:
   - **DELETE:** `https://icebreakerconnect.com/api/auth/callback/google` ❌
   - **KEEP:** `http://localhost:3000/api/auth/gmail/callback` ✅
   - **KEEP:** `https://icebreakerconnect.com/api/auth/gmail/callback` ✅
   - **KEEP:** `https://www.icebreakerconnect.com/api/auth/gmail/callback` ✅
5. Click **Save**
6. Wait 1-2 minutes for changes to propagate

## 📝 Why This Happened

The incorrect URI `/api/auth/callback/google` might be from an old configuration or a different OAuth flow. The Gmail OAuth flow uses `/api/auth/gmail/callback` (as defined in your code).

## ✅ After Fixing

Once you remove the incorrect URI and keep only the 3 correct ones, the `redirect_uri_mismatch` error should be resolved.

## 🔍 Verify

After saving, try connecting Gmail again. The error should be gone because:
- The code uses: `/api/auth/gmail/callback`
- Google Cloud Console will have: `/api/auth/gmail/callback`
- They will match! ✅


