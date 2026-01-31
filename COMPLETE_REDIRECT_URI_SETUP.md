# Complete Redirect URI Setup for icebreakerconnect.com

## Google Cloud Console Configuration

### Authorized JavaScript Origins (Already Configured ✅)
- `http://localhost:3000`
- `https://icebreakerconnect.com`
- `https://www.icebreakerconnect.com`

### Authorized Redirect URIs (Need to Add)

You currently have:
- ✅ `https://icebreakerconnect.com/api/auth/gmail/callback`

**You should also add:**
- ❌ `http://localhost:3000/api/auth/gmail/callback` (for local development)
- ❌ `https://www.icebreakerconnect.com/api/auth/gmail/callback` (if users can access via www)

## Complete List of Redirect URIs to Add:

1. **Production (non-www):**
   ```
   https://icebreakerconnect.com/api/auth/gmail/callback
   ```
   ✅ Already added

2. **Production (www):**
   ```
   https://www.icebreakerconnect.com/api/auth/gmail/callback
   ```
   ⚠️ **ADD THIS** - If your domain redirects www to non-www or vice versa, you need both

3. **Local Development:**
   ```
   http://localhost:3000/api/auth/gmail/callback
   ```
   ⚠️ **ADD THIS** - Required for local testing

## Steps to Add Missing URIs:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to: **APIs & Services** > **Credentials**
3. Click on your **OAuth 2.0 Client ID**
4. Under **Authorized redirect URIs**, click **"+ Add URI"** for each missing one:
   - `http://localhost:3000/api/auth/gmail/callback`
   - `https://www.icebreakerconnect.com/api/auth/gmail/callback`
5. Click **Save**
6. Wait 1-2 minutes for changes to propagate

## Vercel Environment Variables

In Vercel, set:
```
GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
```

The code will automatically use the request origin, so it will work for both `icebreakerconnect.com` and `www.icebreakerconnect.com` as long as both redirect URIs are in Google Cloud Console.

## Why You Need Both www and non-www:

If your domain can be accessed via both:
- `https://icebreakerconnect.com`
- `https://www.icebreakerconnect.com`

Then Google OAuth needs both redirect URIs configured, because the redirect URI must match the exact domain the user is accessing from.


