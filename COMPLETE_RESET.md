# Complete Reset Instructions

## 🚨 If Nothing Works (Including Sign-In)

Run this complete reset to pull fresh code from GitHub:

### Quick Method (Use Script):

```bash
cd /Users/y4seenm/IcebreakerFrontEnd
chmod +x RESET_AND_RUN.sh
./RESET_AND_RUN.sh
```

### Manual Method:

```bash
cd /Users/y4seenm/IcebreakerFrontEnd

# 1. Kill all dev servers
lsof -ti:3000,3001,3002 | xargs kill -9 2>/dev/null

# 2. Stash local changes
git stash push -m "Reset stash"

# 3. Hard reset to GitHub
git fetch origin
git reset --hard origin/main

# 4. Clean everything
rm -rf node_modules package-lock.json .next

# 5. Fresh install
npm install

# 6. Start server
npm run dev
```

## ✅ What This Does:

1. ✅ Kills all processes on ports 3000, 3001, 3002
2. ✅ Stashes your local changes
3. ✅ Hard resets to match GitHub exactly
4. ✅ Removes node_modules and lock files
5. ✅ Fresh npm install
6. ✅ Starts server on port 3000

## 🔍 After Reset, Check:

1. **Server starts**: http://localhost:3000
2. **Sign-in page**: http://localhost:3000/sign-in
3. **Google sign-in button works**
4. **Firebase config**: Make sure `.env.local` has:
   ```
   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   ```

## 🐛 If Sign-In Still Doesn't Work:

1. Check browser console for errors
2. Verify Firebase config in `.env.local`
3. Check Firebase project settings in Firebase Console
4. Ensure Google Sign-In is enabled in Firebase Authentication


