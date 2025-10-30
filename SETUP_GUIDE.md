# 🚀 IceBreaker Setup Guide

## ✅ Current Status

Your dev server is running at **http://localhost:3000**

## 🔑 Required API Keys Configuration

You need to fill in the API keys in `.env.local`. Here's where to get each one:

### 1. Firebase Configuration (REQUIRED)

**Firebase Client Keys** (`NEXT_PUBLIC_FIREBASE_*`)
- Go to [Firebase Console](https://console.firebase.google.com/)
- Select your project
- Go to **Project Settings** (gear icon) > **General**
- Scroll to "Your apps" section
- Copy the config values and paste them into `.env.local`

**Firebase Admin Key** (`FIREBASE_SERVICE_ACCOUNT_KEY`)
- In Firebase Console > **Project Settings** > **Service Accounts**
- Click **"Generate New Private Key"**
- Download the JSON file
- Convert to single-line JSON (remove all newlines except in the private_key field)
- Paste the entire JSON as the value for `FIREBASE_SERVICE_ACCOUNT_KEY`

### 2. Claude AI API (REQUIRED for resume analysis)

- Go to [Anthropic Console](https://console.anthropic.com/)
- Sign up or log in
- Navigate to **API Keys**
- Click **"Create Key"**
- Copy the key (starts with `sk-ant-`)
- Paste into `CLAUDE_API_KEY` in `.env.local`

### 3. Google Custom Search API (REQUIRED for professor search)

**API Key:**
- Go to [Google Cloud Console](https://console.cloud.google.com/)
- Create a new project or select existing
- Enable **Custom Search API**
- Go to **APIs & Services** > **Credentials**
- Click **"Create Credentials"** > **"API Key"**
- Copy the key and paste into `GOOGLE_CUSTOM_SEARCH_API_KEY`

**Search Engine ID:**
- Go to [Programmable Search Engine](https://programmablesearchengine.google.com/)
- Click **"Add"** to create a new search engine
- Configure to search the entire web
- After creation, copy the **"Search engine ID"**
- Paste into `GOOGLE_CUSTOM_SEARCH_ENGINE_ID`

### 4. Google OAuth (REQUIRED for Gmail integration)

- In [Google Cloud Console](https://console.cloud.google.com/)
- Go to **APIs & Services** > **Credentials**
- Click **"Create Credentials"** > **"OAuth 2.0 Client ID"**
- Application type: **Web application**
- Add authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
- Copy **Client ID** and **Client Secret**
- Paste into `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET`

**Gmail Approver Email:**
- Set `GMAIL_APPROVER_EMAIL` to the email address that will approve outgoing emails

### 5. OpenAI API (Optional)

- Go to [OpenAI Platform](https://platform.openai.com/)
- Navigate to **API Keys**
- Click **"Create new secret key"**
- Copy the key (starts with `sk-`)
- Paste into `OPENAI_API_KEY` in `.env.local`

## 📝 Quick Setup Checklist

- [ ] Fill in all `NEXT_PUBLIC_FIREBASE_*` values
- [ ] Add `FIREBASE_SERVICE_ACCOUNT_KEY` JSON
- [ ] Set up `CLAUDE_API_KEY`
- [ ] Configure `GOOGLE_CUSTOM_SEARCH_API_KEY` and `GOOGLE_CUSTOM_SEARCH_ENGINE_ID`
- [ ] Set up `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET`
- [ ] Set `GMAIL_APPROVER_EMAIL`
- [ ] (Optional) Add `OPENAI_API_KEY`

## 🔄 After Updating .env.local

After you fill in the API keys:

1. **Restart the dev server:**
   ```bash
   # Stop the current server (Ctrl+C in the terminal)
   npm run dev
   ```

2. **Test the setup:**
   - Navigate to http://localhost:3000
   - Sign in with Google/Firebase
   - Try uploading a PDF resume
   - Verify text extraction works
   - Check if AI generates email templates

## 🧪 Testing PDF Extraction

The app uses **PDF.js** for client-side PDF parsing. The worker is loaded from CDN:
```
https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js
```

To test:
1. Make sure you have a valid Firebase configuration
2. Upload a PDF resume on the `/new` page
3. Check the browser console for any errors
4. Verify text is extracted and displayed

## ⚠️ Common Issues

### PDF Extraction Fails
- Check browser console for PDF.js worker errors
- Ensure the CDN URL for pdf.worker.min.js is accessible
- Verify the PDF is not corrupted or password-protected

### Claude API Errors
- Verify `CLAUDE_API_KEY` is correct and starts with `sk-ant-`
- Check you have credits/quota remaining in Anthropic Console
- Ensure the API key has proper permissions

### Google Search Not Finding Professors
- Verify both `GOOGLE_CUSTOM_SEARCH_API_KEY` and `GOOGLE_CUSTOM_SEARCH_ENGINE_ID` are set
- Check your Google Cloud project has Custom Search API enabled
- Ensure your Programmable Search Engine is configured to search the entire web

### Firebase Errors
- Make sure all Firebase config keys are filled in
- Verify the service account JSON is properly formatted (valid JSON)
- Check that Firestore database "icebreaker" exists in your Firebase project

## 📚 Additional Resources

- [Firebase Setup Guide](./FIRESTORE_SETUP.md)
- [Gmail Integration Guide](./GMAIL_INTEGRATION.md)
- [Google Custom Search Setup](./GOOGLE_CUSTOM_SEARCH_SETUP.md)

## 🎯 Next Steps

Once all API keys are configured:
1. Test resume upload and text extraction
2. Verify AI email generation works
3. Test Gmail sending functionality
4. Check dashboard and runs features

**Your dev server is currently running at: http://localhost:3000**

