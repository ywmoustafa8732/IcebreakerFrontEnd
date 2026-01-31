# Production Environment Variables Setup

## For Vercel Deployment (icebreakerconnect.com)

Set these environment variables in your Vercel project:

### 1. App URL
```
NEXT_PUBLIC_APP_URL=https://icebreakerconnect.com
```

### 2. Gmail OAuth Redirect URIs
```
GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
GOOGLE_OAUTH_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
```

## For Local Development (.env.local)

If you want to update your local `.env.local` file, add these lines:

```bash
# Production URLs (for reference)
NEXT_PUBLIC_APP_URL=https://icebreakerconnect.com
GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
GOOGLE_OAUTH_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback

# Local development (uncomment for local dev)
# NEXT_PUBLIC_APP_URL=http://localhost:3000
# GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
# GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
```

## Important: Google Cloud Console

Make sure to add this redirect URI to your Google Cloud Console OAuth credentials:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to: APIs & Services > Credentials
3. Click on your OAuth 2.0 Client ID
4. Under "Authorized redirect URIs", add:
   - `https://icebreakerconnect.com/api/auth/gmail/callback`

## After Updating

1. **Vercel**: Redeploy your application after setting environment variables
2. **Local**: Restart your dev server (`npm run dev`)


