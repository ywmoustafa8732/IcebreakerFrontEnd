# Firestore Security Rules Setup

## Problem
Your Firestore security rules were set to deny all access (`allow read, write: if false`), which prevents your application from working properly.

## Solution
I've created proper Firestore security rules that allow authenticated users to access their own data while keeping everything secure.

## What the Rules Do

The `firestore.rules` file I created:
- ✅ Allows authenticated users to read/write their own user document
- ✅ Allows authenticated users to read/write their own resumes (`users/{userId}/resumes`)
- ✅ Allows authenticated users to read/write their own runs (`users/{userId}/runs`)
- ✅ Allows authenticated users to read/write their own templates (`users/{userId}/templates`)
- ✅ Allows authenticated users to read/write their own drafts (`users/{userId}/drafts`)
- ✅ Allows authenticated users to read/write their own approvals (`users/{userId}/approvals`)
- ✅ Prevents users from accessing other users' data
- ✅ Denies all other access

## How to Deploy the Rules

### Option 1: Using Firebase Console (Easiest - No CLI needed)

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `icebreaker-a1b77`
3. Navigate to **Firestore Database** in the left sidebar
4. Click on the **Rules** tab
5. Copy and paste the contents of `firestore.rules` into the editor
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
   firebase init firestore
   ```
   - Select your project: `icebreaker-a1b77`
   - Use the existing `firestore.rules` file

4. Deploy the rules:
   ```bash
   firebase deploy --only firestore:rules
   ```

## Current Rules Content

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // Helper function to check if user is authenticated
    function isAuthenticated() {
      return request.auth != null;
    }
    
    // Helper function to check if user owns the document
    function isOwner(userId) {
      return isAuthenticated() && request.auth.uid == userId;
    }
    
    // Users collection - users can read/write their own user document
    match /users/{userId} {
      // Users can read and write their own user document
      allow read, write: if isOwner(userId);
      
      // Resumes subcollection - users can read/write their own resumes
      match /resumes/{resumeId} {
        allow read, write: if isOwner(userId);
      }
      
      // Runs subcollection - users can read/write their own runs
      match /runs/{runId} {
        allow read, write: if isOwner(userId);
      }
      
      // Templates subcollection - users can read/write their own templates
      match /templates/{templateId} {
        allow read, write: if isOwner(userId);
      }
      
      // Drafts subcollection - users can read/write their own drafts
      match /drafts/{draftId} {
        allow read, write: if isOwner(userId);
      }
      
      // Approvals subcollection - users can read/write their own approvals
      match /approvals/{approvalId} {
        allow read, write: if isOwner(userId);
      }
    }
    
    // Deny all other access
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

## Testing

After deploying the rules:
1. Try uploading a resume - it should work now
2. Try creating a run - it should save to Firestore
3. Try viewing your runs - you should see your data
4. Try accessing another user's data - it should be denied (as expected)

## Security Features

- **User Isolation**: Each user can only access their own data
- **Authentication Required**: All operations require a logged-in user
- **Path-Based Security**: Security is enforced by the document path structure
- **No Public Access**: Unauthenticated users cannot access any data

## Troubleshooting

### Error: "Missing or insufficient permissions"
- Make sure you're logged in
- Verify the rules have been published in Firebase Console
- Check that your user ID matches the document path

### Error: "Firestore rules not deployed"
- Make sure you've published the rules in Firebase Console
- Wait a few seconds after publishing for rules to propagate

### Rules not working
- Check the Firebase Console Rules tab to verify they're published
- Make sure you're using the correct database name ("icebreaker")
- Verify your user is authenticated before making Firestore calls


