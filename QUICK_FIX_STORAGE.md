# 🚨 QUICK FIX: Storage Upload Error

## The Problem
You're getting: `Firebase Storage: User does not have permission to access 'users/.../resumes/...pdf'. (storage/unauthorized)`

## The Solution (2 minutes)

### Step 1: Open Firebase Console
Go to: https://console.firebase.google.com/project/icebreaker-a1b77/storage/rules

### Step 2: Copy These Rules
Copy the ENTIRE content below:

```
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    // Allow users to upload and read their own resumes
    match /users/{userId}/resumes/{fileName} {
      // Allow read if the user is authenticated and owns the file
      allow read: if request.auth != null && request.auth.uid == userId;
      
      // Allow create, update, delete if the user is authenticated and owns the file
      allow create: if request.auth != null && request.auth.uid == userId;
      allow update: if request.auth != null && request.auth.uid == userId;
      allow delete: if request.auth != null && request.auth.uid == userId;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Allow users to upload and read their own profile pictures
    match /users/{userId}/profile-pictures/{fileName} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.auth.uid == userId;
      allow update: if request.auth != null && request.auth.uid == userId;
      allow delete: if request.auth != null && request.auth.uid == userId;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Deny all other paths
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}
```

### Step 3: Paste and Publish
1. Paste the rules into the editor
2. Click **"Publish"** button
3. Wait 10 seconds
4. Try uploading again!

## That's It!
After publishing, uploads should work immediately.


