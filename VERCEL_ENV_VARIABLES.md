# Vercel Environment Variables for icebreakerconnect.com

## Required Environment Variables

Set these in your Vercel project settings (Settings > Environment Variables):

### Production Domain
```
NEXT_PUBLIC_APP_URL=https://icebreakerconnect.com
```

### Gmail OAuth Redirect URIs
```
GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
GOOGLE_OAUTH_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
```

## Important Notes

1. **Google Cloud Console**: Make sure these redirect URIs are also added to your Google Cloud Console OAuth credentials:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Navigate to APIs & Services > Credentials
   - Edit your OAuth 2.0 Client ID
   - Add to "Authorized redirect URIs":
     - `https://icebreakerconnect.com/api/auth/gmail/callback`

2. **Protocol Required**: Always use `https://` for production URLs (not just `icebreakerconnect.com`)

3. **Local Development**: For local development, you can override with:
   ```
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
   GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
   ```

## How to Update in Vercel

1. Go to your Vercel project dashboard
2. Navigate to Settings > Environment Variables
3. For each variable:
   - Click "Add New" or edit existing
   - Set the variable name (e.g., `NEXT_PUBLIC_APP_URL`)
   - Set the value (e.g., `https://icebreakerconnect.com`)
   - Select environments: Production, Preview, Development
   - Click "Save"
4. Redeploy your application for changes to take effect


