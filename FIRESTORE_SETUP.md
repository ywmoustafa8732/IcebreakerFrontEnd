# Firestore Setup Instructions

## Overview
Your application now properly connects to the "runs created" Firestore collection with user-specific filtering and resume caching.

## Changes Made

### 1. **Resume Caching System** ✅
- Created `/api/resumes` endpoint to store and retrieve user resumes
- Users' resumes are now cached in Firestore under `users/{userId}/resumes`
- When creating a new run, users can reuse their previous resume or upload a new one
- Resume data includes: text, file URL, name, email, and analyzed data

### 2. **User-Specific Runs** ✅
- All runs are now filtered by `userId` in the "runs created" collection
- Each run is properly associated with the user who created it
- The Runs page now only shows runs for the logged-in user

### 3. **Improved Error Handling** ✅
- Better error messages in `/api/analyze-resume`
- Detailed error responses for debugging
- Specific handling for common errors (missing API keys, network issues, parsing errors)

### 4. **Enhanced UI** ✅
- Resume uploader shows cached resume with option to reuse or upload new
- Runs page displays comprehensive run information (candidate, professor, research area)
- Better loading states and error messages

## Required Firestore Setup

### Step 1: Create Firestore Database (if not already done)
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `icebreaker-a1b77`
3. Navigate to **Firestore Database**
4. Click **Create Database**
5. **IMPORTANT**: Name your database **"icebreaker"** (this is configured in the code)
   - If you already created a database with a different name, either:
     - Rename it to "icebreaker" in Firebase Console, OR
     - Update `src/lib/firebase-admin.ts` line 28 to use your database name
6. Choose **Start in production mode**
7. Select a region (preferably close to your users)

### Step 2: ~~Create Required Index~~ (NOT NEEDED!)
✅ **Good news!** Since runs are now stored as subcollections under each user (`users/{userId}/runs`), you **don't need to create a composite index**. The simple timestamp ordering works automatically!

If you previously created an index for the "runs" collection, you can safely delete it.

### Step 3: Set Up Collections Structure

Your Firestore will have the following structure:

```
icebreaker (database name)
│
└── users/
    └── {userId}/                      ← Each user has their own document
        │
        ├── resumes/                   ← Cached resumes subcollection
        │   └── {resumeId}/
        │       ├── resumeText: string
        │       ├── fileUrl: string
        │       ├── fileName: string
        │       ├── name: string
        │       ├── email: string
        │       ├── analyzedData: object
        │       ├── uploadedAt: string (ISO)
        │       └── lastUsed: string (ISO)
        │
        └── runs/                      ← User's runs subcollection
            └── {runId}/
                ├── runName: string
                ├── candidateName: string
                ├── candidateEmail: string
                ├── subject: string
                ├── body: string
                ├── summary: string
                ├── professorName: string
                ├── professorTitle: string
                ├── professorResearch: string
                ├── timestamp: string (ISO)
                └── status: string ("draft", "sent", etc.)
```

**Benefits of this structure:**
- ✅ Each user's data is isolated under their own document
- ✅ No need for complex Firestore indexes
- ✅ Easy to query all runs for a specific user
- ✅ Better security rules (users can only access their own data)
- ✅ Scales well as your user base grows

## Environment Variables Required

Make sure these are set in your `.env.local`:

```bash
# Claude API (for resume analysis)
CLAUDE_API_KEY=your_claude_api_key

# Firebase Admin
FIREBASE_SERVICE_ACCOUNT_KEY='{"type":"service_account",...}'
FIREBASE_STORAGE_BUCKET=your-project.appspot.com

# Google Custom Search API (for professor search) - REQUIRED
GOOGLE_CUSTOM_SEARCH_API_KEY=your_google_api_key
GOOGLE_CUSTOM_SEARCH_ENGINE_ID=your_search_engine_id
```

**📘 See `GOOGLE_CUSTOM_SEARCH_SETUP.md` for detailed setup instructions!**

## Testing the Setup

1. **Test Resume Upload**:
   - Go to `/new`
   - Upload a resume
   - Verify it's analyzed and cached

2. **Test Resume Reuse**:
   - Go to `/new` again
   - You should see your previous resume
   - Click "Use this resume" to generate a new email template

3. **Test Runs Page**:
   - Go to `/runs`
   - Verify you see only your runs
   - Check that all run details are displayed correctly

## Troubleshooting

### Error: "Missing userId parameter"
- Make sure you're logged in
- Check that the Firebase user is properly initialized

### Error: "Database index required"
- Follow Step 2 above to create the Firestore index
- Wait 2-5 minutes for the index to be built

### Error: "CLAUDE_API_KEY not configured"
- Set the `CLAUDE_API_KEY` in your `.env.local` file
- Restart your development server

### Error: "Firestore database not initialized"
- Follow Step 1 above to create your Firestore database

## Features

✅ Resume caching - upload once, reuse forever  
✅ User-specific runs - each user sees only their runs  
✅ Better error messages - know exactly what went wrong  
✅ Improved UI - clearer information display  
✅ Automatic professor matching - AI finds relevant professors  
✅ Personalized email templates - unique for each run  

## Next Steps

Consider implementing:
- Ability to delete old resumes
- Ability to edit saved runs
- Email sending functionality
- Run analytics and tracking
- Bulk operations for multiple runs

