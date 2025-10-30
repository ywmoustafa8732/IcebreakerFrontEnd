# ⚡ Quick Start Guide

## 🎉 Server is Already Running!

Your dev server is **live** at: **http://localhost:3000**

---

## ⚠️ Action Required: Configure API Keys

The app needs API keys to work. Follow these steps:

### 1. Open .env.local
```bash
code .env.local
# or use any text editor
```

### 2. Fill in These Critical Keys

#### Get Firebase Keys
1. Go to https://console.firebase.google.com/
2. Select your project → Settings → General
3. Copy all `NEXT_PUBLIC_FIREBASE_*` values

#### Get Claude API Key
1. Go to https://console.anthropic.com/
2. Create an API key (starts with `sk-ant-`)
3. Paste into `CLAUDE_API_KEY`

#### Get Google Custom Search
1. Go to https://console.cloud.google.com/
2. Enable Custom Search API
3. Create API key → Paste into `GOOGLE_CUSTOM_SEARCH_API_KEY`
4. Go to https://programmablesearchengine.google.com/
5. Create search engine → Copy ID → Paste into `GOOGLE_CUSTOM_SEARCH_ENGINE_ID`

#### Get Google OAuth Keys
1. In Google Cloud Console → Credentials
2. Create OAuth 2.0 Client ID
3. Add redirect: `http://localhost:3000/api/auth/callback/google`
4. Copy Client ID and Secret

### 3. Restart the Server

After adding keys:
```bash
# Press Ctrl+C in terminal to stop server
npm run dev
```

---

## 🧪 Test the App

1. **Open** http://localhost:3000
2. **Sign In** with Google/Firebase
3. **Go to** http://localhost:3000/new
4. **Upload** a PDF resume
5. **Watch** as AI generates an email template!

---

## 📚 Need More Help?

- 📖 **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Detailed setup with links
- 📋 **[ENV_VARIABLES_CHECKLIST.md](./ENV_VARIABLES_CHECKLIST.md)** - Variable checklist
- 📊 **[DEPLOYMENT_STATUS.md](./DEPLOYMENT_STATUS.md)** - Full status report

---

## 🚨 Troubleshooting

**PDF Upload Not Working?**
- Check browser console (F12)
- Verify Firebase config is complete
- Make sure PDF.js worker CDN is accessible

**"API configuration error"?**
- Verify `CLAUDE_API_KEY` is set
- Check for typos or extra spaces
- Restart server after changes

**"Professor search failed"?**
- Check `GOOGLE_CUSTOM_SEARCH_API_KEY`
- Verify `GOOGLE_CUSTOM_SEARCH_ENGINE_ID`
- Make sure Custom Search API is enabled

---

## ✅ Quick Check

```bash
# Is the server running?
curl http://localhost:3000

# Check Node version
node --version

# View package versions
npm list pdfjs-dist pdf-parse
```

---

**Current Status:**
- ✅ Server: http://localhost:3000
- ✅ Dependencies: Installed
- ✅ PDF Libraries: Ready
- ⚠️ API Keys: Need configuration

**Start here:** Edit `.env.local` → Add API keys → Restart server → Test!

