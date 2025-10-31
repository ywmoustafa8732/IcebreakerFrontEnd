# Campaign Folders Feature

## Overview
The Campaign Folders feature allows users to organize their outreach runs into different campaigns or folders, making it easier to manage multiple outreach efforts simultaneously.

## Features Implemented

### 1. Campaign Organization
- **Multiple Campaigns**: Create and organize runs into custom campaigns like "Professor Outreach", "Startup Internships", etc.
- **Default Campaigns**: Pre-populated with common campaign types for quick selection
- **Custom Campaigns**: Create new campaigns on-the-fly during run creation
- **Uncategorized Folder**: Automatic fallback for runs without a specified campaign

### 2. Campaign Selector
**Location**: Step 4 of the New Run Form (`/new`)

**Features**:
- Dropdown selector with folder icons
- Quick-create button (+) to add new campaigns
- Custom campaign names saved per user
- Persistent across sessions (stored in localStorage)

**Default Campaign Templates**:
- Professor Outreach
- Startup Internships
- Industry Networking
- Research Opportunities
- Job Applications

### 3. Organized Dashboard
**Location**: Runs Page (`/runs`)

**Features**:
- **Collapsible Folders**: Click to expand/collapse each campaign
- **Run Count Badge**: Shows number of runs in each campaign
- **Folder Icons**: Visual hierarchy with folder and chevron icons
- **Smart Sorting**: Alphabetical order with "Uncategorized" always at the end
- **Default State**: "Uncategorized" folder expanded by default

### 4. Delete Functionality
**Features**:
- **Delete Button**: Trash icon on each run card in the dashboard
- **Confirmation Dialog**: "Are you sure?" modal before deletion
- **Safe Deletion**: Prevents accidental run removal
- **Real-time Updates**: Dashboard refreshes automatically after deletion
- **Optimistic UI**: Shows loading state during deletion

## Data Model

### Updated GeneratedTemplate Type
```typescript
export type GeneratedTemplate = {
  // ... existing fields
  campaign?: string; // Folder/campaign name for organization
}
```

### Firestore Schema
Each run document now includes:
- `campaign`: String field (defaults to "Uncategorized")
- Stored in: `users/{userId}/runs/{runId}`

## API Endpoints

### Create Run (POST)
**Endpoint**: `/api/templates`
**New Field**: `campaign` (string, optional, defaults to "Uncategorized")

### Delete Run (DELETE)
**Endpoint**: `/api/templates?userId={userId}&runId={runId}`
**Method**: DELETE
**Returns**: Success confirmation or error details

## User Interface

### Campaign Selector Component
**File**: `src/components/dashboard/campaign-selector.tsx`

**Props**:
- `value`: Currently selected campaign
- `onChange`: Callback when campaign changes
- `userId`: User ID for persisting custom campaigns

**Behavior**:
- Loads user's custom campaigns from localStorage
- Merges with default campaigns
- Saves new campaigns automatically
- Validates campaign uniqueness

### Runs Dashboard
**File**: `src/app/(protected)/runs/page.tsx`

**Layout**:
```
Campaign 1 [Folder Icon] [3 runs] [▼]
  ├─ Run Card 1 [Delete Button]
  ├─ Run Card 2 [Delete Button]
  └─ Run Card 3 [Delete Button]

Campaign 2 [Folder Icon] [1 run] [▶]
  (collapsed)
```

## User Workflow

### Creating a Run with Campaign
1. Navigate to `/new`
2. Upload resume (Step 1)
3. Choose target audience (Step 2)
4. Review generated email (Step 3)
5. **Select or create campaign** (Step 4)
6. Save to drafts

### Organizing Existing Runs
- All existing runs automatically assigned to "Uncategorized"
- Future runs will use selected campaign
- Campaign persists for user's next run creation

### Deleting a Run
1. Navigate to `/runs`
2. Expand the campaign folder
3. Click trash icon on unwanted run
4. Confirm deletion in dialog
5. Run removed from dashboard

## Storage

### Campaign Preferences
**Location**: Browser localStorage
**Key**: `campaigns-{userId}`
**Format**: JSON array of strings
**Example**:
```json
["PhD Research Positions", "Biotech Internships", "Consulting Outreach"]
```

### Run Data
**Location**: Firestore
**Path**: `users/{userId}/runs/{runId}`
**Field**: `campaign` (string)

## Benefits

1. **Better Organization**: Separate different outreach initiatives
2. **Easy Navigation**: Collapsible folders reduce clutter
3. **Campaign Tracking**: See runs per campaign at a glance
4. **Flexible Management**: Create campaigns as needed
5. **Clean Dashboard**: Delete unwanted runs easily
6. **Scalability**: Handle hundreds of runs across multiple campaigns

## Future Enhancements

Potential improvements:
- Campaign-level statistics (success rate, response rate)
- Bulk actions (delete all in campaign, move between campaigns)
- Campaign templates with pre-filled settings
- Campaign sharing between users
- Archive campaigns instead of deleting runs
- Campaign-based filters and search
- Export runs by campaign

## Technical Notes

### State Management
- Campaign expansion state: React useState with Set
- Run data: TanStack Query for caching and refetching
- Delete mutation: TanStack Query useMutation with optimistic updates

### Performance
- Runs grouped in memory (client-side)
- No additional Firestore queries needed
- Efficient re-renders with React keys
- Lazy loading of collapsed campaigns

### Accessibility
- Keyboard navigation for campaign toggles
- ARIA labels for screen readers
- Focus management in delete dialog
- Color contrast for folder icons

## Testing Recommendations

1. **Create Multiple Campaigns**: Verify custom campaigns persist
2. **Expand/Collapse**: Test folder toggle behavior
3. **Delete Runs**: Confirm deletion with and without confirmation
4. **Empty Campaigns**: Check behavior when campaign has no runs
5. **Migration**: Verify existing runs show in "Uncategorized"
6. **Cross-session**: Log out and back in to test persistence

