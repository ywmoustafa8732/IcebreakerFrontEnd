# 📋 Environment Variables Checklist

## Status: ⚠️ CONFIGURATION REQUIRED

Your `.env.local` file has been created with all required variables, but you need to fill in your actual API keys.

## 🔴 Critical Variables (App won't work without these)

### Firebase Configuration
```bash
NEXT_PUBLIC_FIREBASE_API_KEY=________________
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=________________
NEXT_PUBLIC_FIREBASE_PROJECT_ID=________________
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=________________
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=________________
NEXT_PUBLIC_FIREBASE_APP_ID=________________
FIREBASE_SERVICE_ACCOUNT_KEY=________________
FIREBASE_STORAGE_BUCKET=________________
```

### Claude AI (Resume Analysis)
```bash
CLAUDE_API_KEY=sk-ant-________________
```

### Google Custom Search (Professor Discovery)
```bash
GOOGLE_CUSTOM_SEARCH_API_KEY=________________
GOOGLE_CUSTOM_SEARCH_ENGINE_ID=________________
```

### Google OAuth (Gmail Integration)
```bash
GOOGLE_OAUTH_CLIENT_ID=________________.apps.googleusercontent.com
GOOGLE_OAUTH_CLIENT_SECRET=________________
GOOGLE_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/callback/google
GMAIL_APPROVER_EMAIL=________________@example.com
```

## 🟡 Optional Variables

### OpenAI (Alternative AI features)
```bash
OPENAI_API_KEY=sk-________________
OPENAI_MODEL=gpt-4o-mini
```

### Firebase Emulator (Local Development)
```bash
# NEXT_PUBLIC_FIREBASE_EMULATOR_HOST=localhost
# NEXT_PUBLIC_FIREBASE_EMULATOR_PORTS={"auth":9099,"firestore":8080,"storage":9199}
```

## 🔧 How to Configure

1. **Edit the .env.local file:**
   ```bash
   nano .env.local
   # or
   code .env.local
   ```

2. **Replace placeholder values** with your actual API keys

3. **Save the file**

4. **Restart the dev server** (if it's running):
   - Press `Ctrl+C` to stop
   - Run `npm run dev` to restart

## ✅ Verification Steps

After configuring your environment variables:

1. **Test Firebase Connection**
   - Navigate to http://localhost:3000
   - Try to sign in
   - If successful, Firebase is configured correctly

2. **Test PDF Upload**
   - Go to http://localhost:3000/new
   - Upload a PDF resume
   - Check if text extraction works (you'll see progress indicators)

3. **Test Claude AI**
   - After uploading a resume, check if an email template is generated
   - If you see "Analysis incomplete" or API errors, check `CLAUDE_API_KEY`

4. **Test Professor Search**
   - Upload a resume and specify a target institution
   - If no professors are found, check `GOOGLE_CUSTOM_SEARCH_API_KEY` and `GOOGLE_CUSTOM_SEARCH_ENGINE_ID`

5. **Test Gmail Integration**
   - Try to send an email from the app
   - If OAuth fails, check `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET`

## 🚨 Expected Warnings (Safe to Ignore)

When the server starts, you may see these warnings (they're normal):

```
⚠️ FIREBASE_SERVICE_ACCOUNT_KEY is not set
⚠️ OPENAI_API_KEY is not set  
⚠️ Claude API key is not configured
```

These warnings will disappear once you fill in the actual API keys.

## 🐛 Troubleshooting

### "Missing Firebase client configuration"
- Check that all `NEXT_PUBLIC_FIREBASE_*` variables are set
- Make sure there are no typos in the variable names
- Restart the dev server after making changes

### "Claude API key is not configured"
- Verify `CLAUDE_API_KEY` starts with `sk-ant-`
- Check for extra spaces or quotes around the key
- Ensure the key hasn't been revoked in Anthropic Console

### "Google Custom Search API failed"
- Verify the API is enabled in Google Cloud Console
- Check that you haven't exceeded your quota
- Make sure the Search Engine ID is correct

### PDF Extraction Not Working
- Check browser console for errors (F12 > Console)
- Verify PDF.js worker CDN is accessible
- Try with a different PDF file

## 📖 See Also

- [SETUP_GUIDE.md](./SETUP_GUIDE.md) - Detailed setup instructions with links
- [FIRESTORE_SETUP.md](./FIRESTORE_SETUP.md) - Firebase/Firestore configuration
- [GMAIL_INTEGRATION.md](./GMAIL_INTEGRATION.md) - Gmail OAuth setup
- [GOOGLE_CUSTOM_SEARCH_SETUP.md](./GOOGLE_CUSTOM_SEARCH_SETUP.md) - Custom Search setup

---

**Current Status:** Dev server is running at http://localhost:3000 ✅  
**Configuration Status:** Environment variables need to be filled in ⚠️

