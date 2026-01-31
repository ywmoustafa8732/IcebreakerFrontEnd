# Google Cloud Console Configuration Fix

## What You Need to Add

In your Google Cloud Console OAuth 2.0 Client ID settings, you need to add one more redirect URI:

### Add This to "Authorized redirect URIs":
```
http://localhost:3000/api/auth/gmail/callback
```

## Current Configuration (What You Have):

✅ **Authorized JavaScript origins:**
- http://localhost:3000
- https://icebreakerconnect.com
- https://www.icebreakerconnect.com

✅ **Authorized redirect URIs:**
- https://icebreakerconnect.com/api/auth/gmail/callback
- ❌ **MISSING:** http://localhost:3000/api/auth/gmail/callback ← **ADD THIS**

## Steps to Fix:

1. Go to Google Cloud Console → APIs & Services → Credentials
2. Click on your OAuth 2.0 Client ID
3. Under "Authorized redirect URIs", click "+ Add URI"
4. Add: `http://localhost:3000/api/auth/gmail/callback`
5. Click "Save"
6. Wait 1-2 minutes for changes to propagate

After this, both production and local development will work!


