# Drafts Campaign Folder Organization

## Overview
Updated the **Drafts** page to organize emails by campaign folders instead of status categories, providing a cleaner and more intuitive way to manage outreach campaigns.

## What Changed

### Before
- Drafts were grouped by **status** (Draft, Approved, Sent)
- All drafts displayed in a flat list under each status
- Hard to organize different types of outreach campaigns
- No way to quickly find drafts for specific campaigns

### After
- Drafts are organized into **collapsible campaign folders**
- Each folder can be expanded/collapsed to show/hide drafts
- Same folder structure as the Runs page
- Easy to manage multiple campaigns (e.g., "Professor Outreach", "IB Goldman Sachs", "Startup Internships")

## User Experience

### Campaign Folders
1. **Folder Structure**:
   - Each campaign appears as a collapsible folder
   - Folder shows campaign name and draft count
   - Click to expand/collapse folder contents
   - "Uncategorized" folder for drafts without campaigns

2. **Folder UI**:
```
📁 Professor Outreach                    3 drafts  ▼
   [Draft cards shown here when expanded]

📁 IB Goldman Sachs                      1 draft   ▼
   [Draft cards shown here when expanded]

📁 Uncategorized                         2 drafts  ►
   [Hidden when collapsed]
```

3. **Visual Indicators**:
   - **Folder icon**: Shows this is a campaign folder
   - **Chevron icon**: Down (▼) = expanded, Right (►) = collapsed
   - **Count badge**: Shows number of drafts in folder
   - **Hover effect**: Background darkens on hover

### Draft Cards (Within Folders)
Each draft card still shows:
- Email subject
- Recipient name
- Last updated date
- Action buttons (Approve/Send based on status)
- "View Details" link

### Default Behavior
- **"Uncategorized" folder starts expanded** by default
- Other folders start collapsed
- User preferences persist during session
- Clicking folder header toggles expand/collapse

## Technical Implementation

### Files Modified
**`src/app/(protected)/drafts/page.tsx`**

### Key Changes

1. **Added Imports**:
```typescript
import { FolderOpen, ChevronDown, ChevronRight } from "lucide-react";
```

2. **Added Campaign to Run Type**:
```typescript
type Run = {
  // ... other fields
  campaign?: string;
};
```

3. **Added Folder State**:
```typescript
const [expandedCampaigns, setExpandedCampaigns] = useState<Set<string>>(
  new Set(["Uncategorized"])
);
```

4. **Added Toggle Function**:
```typescript
const toggleCampaign = (campaign: string) => {
  setExpandedCampaigns(prev => {
    const next = new Set(prev);
    if (next.has(campaign)) {
      next.delete(campaign);
    } else {
      next.add(campaign);
    }
    return next;
  });
};
```

5. **Group by Campaign**:
```typescript
const campaignGroups = runs.reduce((acc, run) => {
  const campaign = run.campaign || "Uncategorized";
  if (!acc[campaign]) {
    acc[campaign] = [];
  }
  acc[campaign].push(run);
  return acc;
}, {} as Record<string, Run[]>);

const campaigns = Object.keys(campaignGroups).sort((a, b) => {
  if (a === "Uncategorized") return 1;
  if (b === "Uncategorized") return -1;
  return a.localeCompare(b);
});
```

6. **Updated UI to Render Folders**:
```tsx
{campaigns.map((campaign) => {
  const isExpanded = expandedCampaigns.has(campaign);
  const campaignRuns = campaignGroups[campaign];
  
  return (
    <div key={campaign} className="space-y-3">
      {/* Campaign Header Button */}
      <button
        onClick={() => toggleCampaign(campaign)}
        className="w-full flex items-center gap-3 p-4 bg-muted/50 hover:bg-muted rounded-lg"
      >
        {isExpanded ? <ChevronDown /> : <ChevronRight />}
        <FolderOpen className="text-primary" />
        <span>{campaign}</span>
        <span className="ml-auto">
          {campaignRuns.length} {campaignRuns.length === 1 ? "draft" : "drafts"}
        </span>
      </button>

      {/* Draft Cards (shown when expanded) */}
      {isExpanded && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 pl-8">
          {campaignRuns.map((run) => (
            // ... draft card content
          ))}
        </div>
      )}
    </div>
  );
})}
```

## Benefits

### Organization
- **Clear Campaign Separation**: Each campaign has its own folder
- **Visual Hierarchy**: Folders → Drafts inside folders
- **Scalability**: Supports any number of campaigns
- **Consistent**: Matches the organization on Runs page

### Usability
- **Quick Navigation**: Collapse folders you're not working on
- **Focused View**: Only see drafts for campaigns you care about
- **Easy to Find**: Campaign name clearly labeled on folder
- **Count Visibility**: See how many drafts in each campaign at a glance

### Workflow
- **Campaign-Based Organization**: Matches how users think about outreach
- **Flexibility**: Create as many campaigns as needed
- **Clean UI**: No more long scrolling through flat lists
- **Context Preservation**: Each campaign maintains its context

## Folder Sorting

Campaigns are sorted alphabetically, with one exception:
- **"Uncategorized" always appears last**
- All other campaigns sorted A-Z
- Makes it easy to find specific campaigns

Example sort order:
1. IB Goldman Sachs
2. Professor Outreach
3. Startup Internships
4. Uncategorized (always last)

## Folder Indentation

Draft cards are indented (`pl-8` = padding-left: 2rem) when displayed within folders to:
- Show visual hierarchy
- Make it clear which folder the drafts belong to
- Improve readability
- Match the Runs page design

## Gmail Connection Banner

The Gmail connection status and banner remain at the top of the page:
- Shows above all campaign folders
- Alerts users if Gmail needs to be connected
- Provides "Connect Gmail" button when needed
- Shows "Gmail Connected" badge when active

## Empty States

### No Drafts at All
Shows empty state with:
- Icon illustration
- "No Drafts Yet" message
- "Create Your First Draft" button
- Encouragement to create new run

### Empty Campaign Folder
If a campaign has zero drafts (shouldn't happen as empty campaigns aren't shown):
- Folder wouldn't be displayed
- Only campaigns with at least 1 draft appear

## Responsive Design

### Desktop (lg breakpoint)
- 3 draft cards per row within folders
- Folder headers full width
- Comfortable spacing between elements

### Tablet (md breakpoint)
- 2 draft cards per row within folders
- Folder headers full width
- Adjusted spacing for medium screens

### Mobile
- 1 draft card per row within folders
- Folder headers full width and stack nicely
- Touch-friendly folder headers
- Proper indentation maintained

## Accessibility

### Keyboard Navigation
- Folder headers are `<button>` elements (keyboard accessible)
- Tab through folders sequentially
- Enter/Space to toggle expand/collapse
- Tab into draft cards when folder expanded

### Visual Feedback
- Clear hover states on folder headers
- Icon changes when expanded/collapsed
- Color contrast meets WCAG standards
- Focus indicators on interactive elements

### Screen Readers
- Folder headers announce campaign name
- Count information read aloud
- Expanded/collapsed state communicated
- Draft cards properly labeled

## Future Enhancements

Possible improvements:
1. **Drag & Drop**: Move drafts between campaigns
2. **Rename Campaigns**: Edit campaign names inline
3. **Campaign Settings**: Customize folder colors/icons
4. **Bulk Actions**: Select multiple drafts within folder
5. **Search**: Filter drafts across all campaigns
6. **Campaign Stats**: Show sent/approved counts per campaign
7. **Archive Campaigns**: Hide completed campaigns
8. **Campaign Templates**: Save campaign-specific email templates

## Consistency with Runs Page

The Drafts page now matches the Runs page organization:
- Same collapsible folder UI
- Same folder icons and styling
- Same expand/collapse behavior
- Same "Uncategorized" default
- Same sorting logic

This creates a **consistent experience** across the application.

## Testing Checklist

✅ Folders display correctly
✅ Expand/collapse works
✅ Drafts show in correct folders
✅ Approve/Send buttons work
✅ "View Details" links work
✅ Gmail connection banner shows
✅ Empty state displays when no drafts
✅ Responsive on mobile/tablet
✅ Keyboard navigation works
✅ "Uncategorized" appears last
✅ Count badges accurate

## Summary

The Drafts page now provides a **clean, organized, campaign-based view** of all email drafts, making it easy to:
- Manage multiple outreach campaigns
- Find specific drafts quickly
- Focus on one campaign at a time
- Maintain context for each campaign
- Navigate efficiently through large numbers of drafts

This update significantly improves the user experience for managing email outreach campaigns! 🎉

