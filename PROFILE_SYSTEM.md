# Profile System & Social Features

## Overview

IceBreaker now includes a complete profile and networking system where users can create profiles, discover other researchers, and connect via messaging.

## Features

### 1. User Profiles

**Location:** `/settings`

**Fields:**
- Full name
- Profile picture (upload/remove)
- Current school/university
- Education level (High School, Undergraduate, Graduate, Postdoc, Other)
- Graduation year
- High school (optional)
- Research interests (comma-separated tags)
- Research description (optional)
- Privacy toggle (make profile discoverable)

**Profile Picture:**
- Supports JPG, PNG, GIF
- Max 5MB file size
- Uploaded to Firebase Storage
- Publicly accessible URL
- Can be removed at any time

**Profile tied to Gmail:**
- Profile is linked to your Firebase user ID
- Email is automatically populated from Gmail OAuth
- Accessible from Settings page

### 2. Discover Researchers

**Location:** `/profiles`

**Features:**
- Browse all public profiles
- Search by name, school, or research interests
- Filter by specific research interest tags
- Displays:
  - Profile picture
  - Name and education level
  - Current school and graduation year
  - Research interest tags
  - Research description (truncated)
  - "Break the Ice" button (to message them)

**Search:**
- Real-time search across all profile fields
- Filters as you type
- Shows matched profiles instantly

**Filter by Interest:**
- Click any research interest tag to filter
- Shows "All" to clear filter
- Displays top 10 most common interests

### 3. Break the Ice Messaging

**Send Messages:**
- Click "Break the Ice" on any profile
- Modal opens with pre-filled subject
- Compose a personalized message
- Message is sent to recipient

**View Messages:**
- Location: `/messages`
- Shows all incoming messages
- Displays:
  - Sender's name and profile picture
  - Subject line
  - Message content
  - Time sent (e.g., "2 hours ago")
  - "New" badge for unread messages
- Sorted by most recent first

**Message Storage:**
- Stored in Firestore `messages` collection
- Includes sender/receiver info
- Timestamped
- Read/unread tracking

### 4. Navigation

**New Menu Items:**
- **Discover People** → `/profiles`
- **Messages** → `/messages`
- **Settings** → `/settings` (updated with profile form)

### 5. Dashboard Integration

**Profile Setup Banner:**
- Shows on dashboard if no profile exists
- Prompts user to complete profile
- Automatically hides once profile is created
- Direct link to Settings page

## API Endpoints

### Profile Management

**GET /api/profile?userId=<userId>**
- Fetch user's profile
- Returns profile object or null

**POST /api/profile**
- Create or update profile
- Body: userId + profile fields
- Validates required fields
- Returns saved profile

**POST /api/profile/picture**
- Upload profile picture
- Form data: userId + file
- Validates image type and size
- Returns public URL
- Updates user's profile automatically

**DELETE /api/profile/picture**
- Remove profile picture
- Body: userId
- Sets profilePictureUrl to null

### Profile Discovery

**GET /api/profiles?search=<query>&researchInterest=<interest>&limit=<limit>**
- Search/browse public profiles
- Query params:
  - `search`: Search term (name, school, interests)
  - `researchInterest`: Filter by specific interest
  - `limit`: Max results (default 20)
- Returns: Array of public profiles

### Messaging

**GET /api/messages?userId=<userId>**
- Fetch messages for user
- Returns messages where user is receiver
- Sorted by newest first
- Limit: 50 messages

**POST /api/messages**
- Send a message
- Body: senderId, receiverId, subject, message
- Stores in Firestore
- Returns messageId

## Database Schema

### Users Collection

```
users/{userId}/
  profile:
    name: string
    email: string
    profilePictureUrl: string (optional)
    currentSchool: string
    educationLevel: "high_school" | "undergraduate" | "graduate" | "postdoc" | "other"
    graduationYear: number
    highSchool: string (optional)
    researchInterests: string[]
    researchDescription: string (optional)
    isPublic: boolean
    userId: string
    createdAt: timestamp
    updatedAt: timestamp
```

### Messages Collection

```
messages/{messageId}:
  id: string
  senderId: string
  senderName: string
  senderProfilePicture: string (optional)
  receiverId: string
  subject: string
  message: string
  timestamp: timestamp
  read: boolean
```

## How to Use

### Creating Your Profile

1. Sign in with Gmail
2. Go to **Settings** (or click banner on Dashboard)
3. Fill in your information:
   - Upload a profile picture (optional)
   - Enter your name, school, education details
   - Add research interests (comma-separated)
   - Toggle "Make profile discoverable" if you want others to find you
4. Click **Save Profile**

### Discovering Other Researchers

1. Go to **Discover People** from the menu
2. Browse all public profiles
3. Use search bar to find specific people
4. Click research interest tags to filter
5. Click **Break the Ice** to message someone

### Sending Messages

1. Find a profile on the Discover page
2. Click **Break the Ice**
3. Edit the subject and message
4. Click **Send Message**
5. They'll receive it in their Messages inbox

### Viewing Messages

1. Go to **Messages** from the menu
2. See all incoming collaboration requests
3. "New" badge shows unread messages
4. Messages display sender's info and profile picture

## Privacy

- Profiles are **public by default** (can be found by others)
- Toggle "Make profile discoverable" to OFF to hide your profile
- Private profiles won't appear in search or browse
- Your email is shown in your profile but only visible to signed-in users
- Profile pictures are publicly accessible (Firebase Storage URLs)

## Technical Details

- **Profile pictures** stored in Firebase Storage at `profile-pictures/{userId}/{timestamp}-{filename}`
- **Profiles** stored in Firestore under `users/{userId}/profile`
- **Messages** stored in Firestore `messages` collection
- **Search** performed in-memory after fetching (max 1000 profiles)
- **Real-time updates** via React Query (refetch every 30s)

## Future Enhancements

Consider adding:
- Mark messages as read
- Reply to messages
- Message threads/conversations
- Notifications for new messages
- Profile views/analytics
- Connection requests (LinkedIn-style)
- Endorsements for research interests
- Collaboration history tracking

---

**Status:** ✅ All features implemented and working  
**Server:** Running on http://localhost:3000  
**Build:** Successful

