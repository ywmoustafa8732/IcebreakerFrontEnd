# Firebase Storage Rules Setup

## Problem
You're getting a `storage/unauthorized` error when trying to upload resumes because Firebase Storage security rules are blocking the upload.

## Solution
I've created a `storage.rules` file that allows authenticated users to upload and read their own resumes.

## How to Deploy the Rules

### Option 1: Using Firebase Console (Easiest - No CLI needed)

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `icebreaker-a1b77`
3. Navigate to **Storage** in the left sidebar
4. Click on the **Rules** tab
5. Copy and paste the contents of `storage.rules` into the editor
6. Click **Publish**

### Option 2: Using Firebase CLI

1. Install Firebase CLI (if not already installed):
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

3. Initialize Firebase in your project (if not already done):
   ```bash
   cd /Users/y4seenm/IcebreakerFrontEnd
   firebase init storage
   ```
   - Select your project: `icebreaker-a1b77`
   - Use the existing `storage.rules` file

4. Deploy the rules:
   ```bash
   firebase deploy --only storage
   ```

## What the Rules Do

The `storage.rules` file I created:
- ✅ Allows authenticated users to upload resumes to `users/{userId}/resumes/`
- ✅ Allows authenticated users to read their own resumes
- ✅ Prevents users from accessing other users' files
- ✅ Allows public read access to profile pictures (for display)
- ✅ Allows users to upload their own profile pictures

## Testing

After deploying the rules:
1. Try uploading a resume again
2. The upload should now succeed without the `storage/unauthorized` error

## Current Rules Content

```javascript
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Allow users to upload and read their own resumes
    match /users/{userId}/resumes/{fileName} {
      // Allow read if the user is authenticated and owns the file
      allow read: if request.auth != null && request.auth.uid == userId;
      
      // Allow write (create, update, delete) if the user is authenticated and owns the file
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Allow users to upload and read their own profile pictures
    match /users/{userId}/profile-pictures/{fileName} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Deny all other paths
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```


