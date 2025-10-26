# Gmail Integration Setup

This document explains how the Gmail integration works for sending emails to professors.

## Features

- **OAuth2 Authentication**: Secure Gmail authentication using Google OAuth2
- **Email Sending**: Send personalized emails directly from user's Gmail account
- **Approval Workflow**: Approve emails before sending
- **Status Tracking**: Track draft, approved, and sent states

## Architecture

### 1. Approval Flow

When a user creates a run, it starts with status `draft`. To send it:

1. User navigates to `/drafts`
2. Clicks "Approve" button → status changes to `approved`
3. Clicks "Send" button → triggers Gmail API to send email
4. Status changes to `sent`

### 2. Gmail OAuth Flow

```
User clicks "Connect Gmail"
  ↓
GET /api/auth/gmail?userId={userId}
  ↓
Redirects to Google OAuth consent screen
  ↓
User grants permission
  ↓
Google redirects to /api/auth/gmail/callback?code=...
  ↓
Exchange code for access + refresh tokens
  ↓
Store tokens in Firestore: users/{userId}/gmailTokens
  ↓
Redirect back to /drafts with success message
```

### 3. Sending Email

```
User clicks "Send" on approved email
  ↓
POST /api/runs/{runId}/send
  ↓
Fetch run data from Firestore
  ↓
Verify status is "approved"
  ↓
Get user's Gmail tokens from Firestore
  ↓
Create Gmail API client with tokens
  ↓
Send email using Gmail API
  ↓
Update run status to "sent"
  ↓
Return success
```

## API Endpoints

### `GET /api/auth/gmail?userId={userId}`
Initiates Gmail OAuth flow. Returns auth URL to redirect user to.

**Query Parameters:**
- `userId` (required): Firebase user ID

**Response:**
```json
{
  "authUrl": "https://accounts.google.com/o/oauth2/auth?..."
}
```

### `GET /api/auth/gmail/callback`
OAuth callback endpoint. Google redirects here after user grants permission.

**Query Parameters:**
- `code`: OAuth authorization code
- `state`: userId (passed through from initial request)
- `error`: Error if user denied access

**Behavior:**
- Exchanges code for tokens
- Saves tokens to Firestore
- Redirects to `/drafts` with success/error message

### `PATCH /api/runs/{runId}/approve`
Approves a draft email.

**Request Body:**
```json
{
  "userId": "firebase-user-id"
}
```

**Response:**
```json
{
  "success": true
}
```

### `POST /api/runs/{runId}/send`
Sends an approved email via Gmail API.

**Request Body:**
```json
{
  "userId": "firebase-user-id"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Email sent successfully"
}
```

**Response (Needs Auth):**
```json
{
  "error": "Gmail not connected",
  "details": "Please connect your Gmail account first",
  "needsAuth": true,
  "authUrl": "/api/auth/gmail?userId=..."
}
```

## Environment Variables

Add these to your `.env.local`:

```bash
# Gmail API Configuration
GMAIL_CLIENT_ID=your-client-id.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REDIRECT_URI=http://localhost:3000/api/auth/gmail/callback
```

For production, update `GMAIL_REDIRECT_URI` to your production domain.

## Firestore Data Structure

### Users Collection

```
users/{userId}
  ├── gmailTokens (object)
  │   ├── access_token (string)
  │   ├── refresh_token (string)
  │   ├── scope (string)
  │   ├── token_type (string)
  │   └── expiry_date (number)
  └── gmailConnectedAt (ISO timestamp)
```

### Runs Collection

```
users/{userId}/runs/{runId}
  ├── status: "draft" | "approved" | "sent"
  ├── approvedAt: ISO timestamp (when approved)
  ├── sentAt: ISO timestamp (when sent)
  ├── professorEmail: string (recipient)
  ├── subject: string
  ├── body: string
  └── ... (other fields)
```

## Google Cloud Console Setup

1. **Enable Gmail API**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Enable Gmail API for your project

2. **Create OAuth2 Credentials**:
   - Navigate to "Credentials" → "Create Credentials" → "OAuth client ID"
   - Application type: Web application
   - Authorized redirect URIs: `http://localhost:3000/api/auth/gmail/callback`
   - For production, add your production callback URL

3. **OAuth Consent Screen**:
   - Configure consent screen with app name and details
   - Add scope: `https://www.googleapis.com/auth/gmail.send`
   - Add test users (if in testing mode)

## Security Considerations

1. **Token Storage**: Tokens are stored securely in Firestore with user-level access control
2. **Refresh Tokens**: `access_type: 'offline'` ensures we get refresh tokens for long-term access
3. **Scope Limitation**: Only requests `gmail.send` scope (minimum required permission)
4. **State Parameter**: userId passed via OAuth state parameter to prevent CSRF
5. **Error Handling**: Expired tokens trigger re-authentication flow

## Testing

### Test Approve Flow:
```bash
curl -X PATCH http://localhost:3000/api/runs/{runId}/approve \
  -H "Content-Type: application/json" \
  -d '{"userId": "your-user-id"}'
```

### Test Send Flow (requires connected Gmail):
```bash
curl -X POST http://localhost:3000/api/runs/{runId}/send \
  -H "Content-Type: application/json" \
  -d '{"userId": "your-user-id"}'
```

## Connection Persistence

Gmail connection is **automatically saved** in Firestore after the first OAuth flow:

1. User clicks "Connect Gmail" and completes OAuth
2. Tokens (access_token + refresh_token) stored in Firestore
3. On subsequent visits, the app checks for existing tokens
4. If tokens exist, shows "Gmail Connected" badge
5. User doesn't need to reconnect unless tokens expire

### Checking Connection Status

```typescript
GET /api/auth/gmail/status?userId={userId}
```

**Response:**
```json
{
  "connected": true,
  "connectedAt": "2025-10-26T12:34:56.789Z"
}
```

## UI/UX Features

### Connection Indicator
- **Not Connected**: Shows "Connect Gmail" button
- **Connected**: Shows green checkmark with "Gmail Connected"
- **Connecting**: Shows "Connecting..." loading state

### Warning Banner
If Gmail is not connected and user has drafts, shows:
- Yellow warning banner at top of page
- "Connect Gmail Now" button in banner
- Explains why Gmail connection is needed

### Status Badges
- **Draft**: "Awaiting review" (can approve)
- **Approved**: "Ready to send" (can send)
- **Sent**: "Delivered" (no actions)

### Missing Email Badge
- Red "No email" badge appears on runs missing professor email
- Prevents sending emails without recipient

## Troubleshooting

### "Gmail not connected" error
- **First time**: Click "Connect Gmail" button in drafts page
- **Already connected once**: Tokens should persist automatically
- Complete OAuth flow to grant permissions
- Check Firestore `users/{userId}/gmailTokens` exists

### "Gmail authentication expired" error
- Refresh token may have been revoked
- User needs to reconnect Gmail account
- App will automatically prompt for reconnection

### "Professor email not found" error
- Run must have a `professorEmail` field
- Ensure professor search successfully extracted email
- Red "No email" badge will appear on draft card
- Cannot send until professor email is added

### Buttons not working after connecting Gmail
- ✅ **FIXED**: Status now persists in Firestore
- Page checks connection status on load
- Success message appears after OAuth redirect
- Buttons should be enabled immediately

### Email not sending
- Check Gmail API is enabled in Google Cloud Console
- Verify credentials in `.env.local` are correct
- Check Firestore has valid tokens for user
- Ensure run status is "approved" (not "draft")
- Verify professor email exists in run document
- Look at server logs for detailed error messages

## Future Enhancements

- [ ] Add email preview before sending
- [ ] Support CC/BCC fields
- [ ] Track email opens/clicks
- [ ] Add email templates
- [ ] Bulk send multiple emails
- [ ] Schedule emails for later

