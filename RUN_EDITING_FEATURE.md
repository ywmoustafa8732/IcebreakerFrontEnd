# Run Editing Feature

## Overview
Users can now view detailed information about their runs and edit the generated email templates directly in the browser. All changes are saved back to Firestore.

## Features Implemented

### 1. Detailed Run View (`/runs/[runId]`)

**What you see:**
- Run name and creation date
- Professor information (name, title, research focus)
- Candidate information (name, email, status)
- Full email template (subject + body)

**Actions:**
- "Edit Email" button - enables editing mode
- "Save Changes" button - saves edits to Firestore
- "Cancel" button - discards changes
- "← Back to Runs" button - returns to runs list

### 2. Email Editing

**Edit Mode:**
- Subject field becomes an editable input
- Body becomes a large textarea (20 rows)
- Changes are local until you click "Save Changes"

**Save Functionality:**
- Updates both subject and body in Firestore
- Updates the `updatedAt` timestamp
- Shows success toast notification
- Automatically exits edit mode

### 3. API Endpoints

**GET `/api/runs/[runId]`**
- Fetches a single run from `users/{userId}/runs/{runId}`
- Returns complete run data including email template
- Requires `userId` query parameter

**PATCH `/api/runs/[runId]`**
- Updates subject and/or body of the email
- Updates `updatedAt` timestamp
- Requires `userId` in request body

## File Structure

```
src/
├── app/
│   ├── (protected)/
│   │   └── runs/
│   │       ├── page.tsx                    # List of all runs
│   │       └── [runId]/
│   │           └── page.tsx                # ✨ NEW: Detailed run view with editing
│   └── api/
│       └── runs/
│           └── [runId]/
│               └── route.ts                # ✨ NEW: GET & PATCH endpoints
```

## How to Use

### View a Run:

1. Go to `/runs` page
2. Click "View Details" on any run card
3. You'll see:
   - Professor you're contacting
   - Your candidate information
   - The generated email template

### Edit the Email:

1. On the run details page, click "Edit Email"
2. Modify the subject and/or body text
3. Click "Save Changes"
4. Your edits are saved to Firestore immediately!

### Firestore Data Structure:

```
users/
  {userId}/
    runs/
      {runId}/
        ├── runName: string
        ├── candidateName: string
        ├── candidateEmail: string
        ├── subject: string              ← Editable
        ├── body: string                 ← Editable
        ├── professorName: string
        ├── professorTitle: string
        ├── professorResearch: string
        ├── timestamp: string (ISO)
        ├── updatedAt: string (ISO)      ← Updated on save
        └── status: string
```

## UI Components Used

- **Card**: Container for information sections
- **Input**: For editing email subject
- **Textarea**: For editing email body (large, monospace font)
- **Button**: For edit, save, cancel actions
- **Toast**: For success/error notifications

## Security

- ✅ User authentication required
- ✅ Users can only view/edit their own runs
- ✅ userId is verified on every API call
- ✅ Run ownership is enforced by Firestore path

## Benefits

1. **No Re-generation Needed**: Edit without calling Claude API again
2. **Instant Feedback**: See changes immediately after saving
3. **Version Control**: `updatedAt` timestamp tracks when edits were made
4. **Professional Workflow**: Review and refine AI-generated content
5. **Cost Effective**: Edit without using API credits

## Future Enhancements

Consider adding:
- [ ] Version history (track all changes)
- [ ] Preview mode before sending
- [ ] Bulk edit multiple runs
- [ ] Template variables ({{professorName}}, etc.)
- [ ] Markdown support for formatting
- [ ] Undo/redo functionality
- [ ] Auto-save drafts
- [ ] Email sending integration

