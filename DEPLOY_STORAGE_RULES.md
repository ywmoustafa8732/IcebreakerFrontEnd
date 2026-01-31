# ⚠️ CRITICAL: Deploy Firebase Storage Rules

## The Error You're Seeing
```
Firebase Storage: User does not have permission to access 
'users/yVQ92UIJ4ZZi32Mlcs3nVZzvG8f2/resumes/...pdf'. 
(storage/unauthorized)
```

This means your Firebase Storage security rules are blocking uploads. You need to deploy the rules.

## Quick Fix (2 minutes)

### Option 1: Firebase Console (Easiest - No CLI needed)

1. **Go to Firebase Console**: https://console.firebase.google.com/
2. **Select your project**: `icebreaker-a1b77`
3. **Click "Storage"** in the left sidebar
4. **Click the "Rules" tab** at the top
5. **Copy the ENTIRE contents** of the `storage.rules` file in this project
6. **Paste it into the editor** in Firebase Console
7. **Click "Publish"** button

### Option 2: Firebase CLI (If you have it installed)

```bash
# Install Firebase CLI if needed
npm install -g firebase-tools

# Login
firebase login

# Deploy storage rules
firebase deploy --only storage
```

## What the Rules Do

The `storage.rules` file allows:
- ✅ Authenticated users to upload resumes to `users/{userId}/resumes/`
- ✅ Authenticated users to read their own resumes
- ✅ Authenticated users to delete their own resumes
- ❌ Blocks all other access

## After Deploying

1. Wait 10-30 seconds for rules to propagate
2. Try uploading your resume again
3. It should work!

## Verify Rules Are Deployed

After deploying, check the Firebase Console → Storage → Rules tab. You should see the rules from `storage.rules` file there.


