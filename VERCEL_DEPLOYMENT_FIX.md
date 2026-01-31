# Vercel Deployment Fix Guide

## Issues Found:

1. **Nested `IcebreakerFrontEnd/` directory** - Duplicate nested structure confuses Vercel
2. **Large `node/` binary directory** - Should not be in repository
3. **Missing `vercel.json`** - No explicit Vercel configuration
4. **Potential build size issues** - Large files may exceed limits

## Fixes Applied:

### 1. Created `vercel.json`
- Explicit build configuration
- Root directory set correctly
- Build command specified

### 2. Updated `.gitignore`
- Excludes nested `IcebreakerFrontEnd/` directory
- Excludes `node/` binary directory
- Excludes large binary files

### 3. Next Steps:

**Before pushing, ensure these directories are NOT in your repo:**
```bash
# Check if these are tracked by git
git ls-files | grep -E "(IcebreakerFrontEnd/|node/)"

# If they show up, remove them:
git rm -r --cached IcebreakerFrontEnd/ 2>/dev/null || true
git rm -r --cached node/ 2>/dev/null || true
```

**Then push:**
```bash
git add .
git commit -m "fix: Add vercel.json, update .gitignore to exclude nested directories and binaries"
git push origin main
```

## Vercel Configuration:

The `vercel.json` file now specifies:
- Build command: `npm run build`
- Framework: `nextjs`
- Root directory: `.` (current directory)
- Output directory: `.next`

## Common Vercel Deployment Errors:

1. **"Build failed"** - Check build logs in Vercel dashboard
2. **"File too large"** - The nested directories were likely causing this
3. **"Module not found"** - Ensure all dependencies are in `package.json`
4. **"Environment variables missing"** - Set all required env vars in Vercel dashboard

## Environment Variables Needed in Vercel:

Make sure these are set in your Vercel project settings:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_SERVICE_ACCOUNT_KEY` (as JSON string)
- `CLAUDE_API_KEY` or `ANTHROPIC_API_KEY`
- `OPENAI_API_KEY`
- `GMAIL_CLIENT_ID`
- `GMAIL_CLIENT_SECRET`
- `GMAIL_REDIRECT_URI`
- `GOOGLE_CUSTOM_SEARCH_API_KEY`
- `GOOGLE_CUSTOM_SEARCH_ENGINE_ID`


