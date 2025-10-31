# Approve & Send + Delete Button Features

## Overview
Simplified and improved user experience with:
1. **Single "Approve & Send" button** with double confirmation for sending emails
2. **Visible delete buttons** on dashboard for easy run management

## Feature 1: Approve & Send with Double Confirmation

### Location
Run Details Page (`/runs/[runId]`)

### What Changed
**Before:**
- Separate "approve" and "send" actions (confusing workflow)
- Single confirmation before sending

**After:**
- Single "Approve & Send" button (clear, unified action)
- Double confirmation process (prevents accidental sends)

### User Flow

```
1. User clicks "Approve & Send" button
   ↓
2. First Confirmation Dialog appears:
   "Send Email - Step 1 of 2"
   - Shows recipient name and email
   - Shows email subject
   - User can review details
   - Options: Cancel or Continue →
   ↓
3. Final Confirmation Dialog appears:
   "Final Confirmation - Step 2 of 2"
   - Red warning text: "This is your final confirmation"
   - Emphasizes irreversibility
   - Options: Cancel or Send Email Now
   ↓
4. Email sends immediately
   - Success toast notification
   - Run status updates automatically
   - Page refreshes with new status
```

### Button Visibility
The "Approve & Send" button only appears when:
- Run status is `"draft"` (not already sent)
- Professor email is configured (email address exists)

### UI Details

**Button Styling:**
```tsx
<Button
  onClick={handleApproveAndSend}
  disabled={sendingEmail}
  className="bg-primary hover:bg-primary/90"
>
  <Send className="mr-2 h-4 w-4" />
  {sendingEmail ? "Sending..." : "Approve & Send"}
</Button>
```

**First Confirmation:**
- Title: "Send Email - Step 1 of 2"
- Shows: Recipient name, email, subject
- Message: "Please review the details carefully"
- Buttons: Cancel (outline) | Continue → (primary)

**Final Confirmation:**
- Title: "Final Confirmation - Step 2 of 2"
- Warning: Red text emphasizing finality
- Message: "Cannot be undone" warning
- Shows: Recipient name again
- Buttons: Cancel (outline) | Send Email Now (primary)
- Button disables during send with "Sending..." text

### API Integration

**Endpoint:** `POST /api/runs/[runId]/send`

**Request Body:**
```json
{
  "userId": "user-id-here"
}
```

**Response Handling:**
- Success: Shows success toast, refreshes run data
- Error: Shows error toast with specific error message
- Loading: Disables button, shows "Sending..." text

### Safety Features

1. **Double Confirmation**: Two separate dialogs prevent accidental sends
2. **Clear Warnings**: Final dialog uses red text for emphasis
3. **Disable on Send**: Button disabled during send operation
4. **Error Handling**: Specific error messages if send fails
5. **Status Check**: Only shows button for draft emails with valid recipient

---

## Feature 2: Visible Delete Buttons

### Location
Dashboard Page (`/dashboard`)

### What Changed
**Before:**
- Delete buttons only on `/runs` page in collapsed folders
- Hard to find delete functionality
- No delete option on dashboard

**After:**
- **Trash icon button on every run card** on dashboard
- Easily accessible and visible
- Same confirmation dialog pattern
- Consistent with other delete functionality

### UI Implementation

**Card Layout:**
```tsx
<CardHeader>
  <div className="flex items-start justify-between gap-3">
    <div className="flex-1 min-w-0">
      <CardTitle>Run Name</CardTitle>
      <CardDescription>Details</CardDescription>
    </div>
    <div className="flex items-center gap-2 flex-shrink-0">
      {getStatusBadge(template.status)}
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
        onClick={(e) => handleDeleteClick(e, template)}
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  </div>
</CardHeader>
```

### Button Styling
- **Icon**: Trash2 from `lucide-react`
- **Size**: `h-8 w-8` (compact, fits in header)
- **Colors**:
  - Default: `text-muted-foreground` (subtle)
  - Hover: `text-destructive` (red to indicate danger)
  - Background hover: `bg-destructive/10` (light red bg)
- **Position**: Top-right of card, next to status badge

### Delete Confirmation Dialog

```
User clicks trash icon
   ↓
Confirmation Dialog appears:
   "Delete Run"
   "Are you sure you want to delete [Run Name]?"
   "This action cannot be undone."
   ↓
Options:
   - Cancel (outline button)
   - Delete (red destructive button)
   ↓
If confirmed:
   - API call to delete run
   - Success toast notification
   - Dashboard refreshes automatically
   - Run disappears from list
```

### Click Handling

**Event Prevention:**
```tsx
const handleDeleteClick = (e: React.MouseEvent, template: GeneratedTemplate) => {
  e.preventDefault();  // Don't navigate to run details
  e.stopPropagation(); // Don't trigger parent Link
  setRunToDelete(template);
};
```

This prevents the card's Link from being triggered when clicking delete.

### State Management

**Uses TanStack Query:**
- `useMutation` for delete operation
- `useQueryClient` to invalidate and refresh data
- `invalidateQueries` automatically refetches templates after delete
- Optimistic UI possible (run disappears immediately)

**Loading States:**
- Delete button shows loading state in dialog
- Button text changes to "Deleting..." during operation
- Button disabled during operation

### Deletion Flow

1. **User Action**: Click trash icon
2. **State Update**: `setRunToDelete(template)`
3. **Dialog Opens**: AlertDialog shows with run details
4. **User Confirms**: Clicks "Delete" button
5. **Mutation Triggers**: `deleteMutation.mutate({ userId, runId })`
6. **API Call**: `DELETE /api/templates?userId={id}&runId={id}`
7. **On Success**:
   - Query invalidation → automatic refetch
   - Success toast notification
   - Dialog closes
   - Deleted run removed from UI
8. **On Error**:
   - Error toast with specific message
   - Dialog stays open
   - User can try again or cancel

---

## Technical Implementation

### Files Modified

1. **`src/app/(protected)/dashboard/page.tsx`**
   - Added imports: `useMutation`, `useQueryClient`, `Trash2`, `AlertDialog` components, `useToast`
   - Added state: `runToDelete`, `queryClient`, `toast`
   - Added mutation: `deleteMutation` with API call and cache invalidation
   - Added handlers: `handleDeleteClick`, `handleConfirmDelete`
   - Updated card UI: Added delete button to each card
   - Added AlertDialog: Confirmation dialog at end of component

2. **`src/app/(protected)/runs/[runId]/page.tsx`**
   - Added imports: `Send` icon, `AlertDialog` components
   - Added state: `sendingEmail`, `showSendConfirm`, `showFinalConfirm`
   - Added handlers: `handleApproveAndSend`, `handleFirstConfirm`, `handleFinalSend`
   - Added button: "Approve & Send" in PageHeader actions
   - Added dialogs: Two AlertDialogs for double confirmation

### Dependencies
- `@tanstack/react-query`: State management for mutations
- `lucide-react`: Icons (Trash2, Send)
- `@/components/ui/alert-dialog`: Confirmation dialogs (already added)

### API Endpoints Used

**Delete Run:**
- Method: `DELETE`
- Endpoint: `/api/templates?userId={userId}&runId={runId}`
- Already implemented in previous feature

**Send Email:**
- Method: `POST`
- Endpoint: `/api/runs/[runId]/send`
- Expected to exist from previous implementation

---

## User Benefits

### Approve & Send
1. **Simpler**: One button instead of two separate actions
2. **Safer**: Double confirmation prevents mistakes
3. **Clearer**: Step numbers show progress (1 of 2, 2 of 2)
4. **Professional**: Emphasizes importance of final send
5. **Intuitive**: Single action makes workflow obvious

### Delete Buttons
1. **Accessible**: Delete option visible on main dashboard
2. **Efficient**: No need to navigate to `/runs` page
3. **Quick**: Delete runs with two clicks (trash → confirm)
4. **Visible**: Clear trash icon, turns red on hover
5. **Safe**: Still requires confirmation (prevents accidents)

---

## Testing Recommendations

### Approve & Send Feature

**Test Cases:**
1. **Button Visibility**:
   - Draft email with valid professor email → Button visible
   - Draft email without professor email → Button hidden
   - Sent email → Button hidden

2. **First Confirmation**:
   - Click "Approve & Send" → First dialog opens
   - Verify recipient details shown
   - Click "Cancel" → Dialog closes, no send
   - Click "Continue" → Second dialog opens

3. **Final Confirmation**:
   - Verify warning text is red/prominent
   - Click "Cancel" → Dialog closes, no send
   - Click "Send Email Now" → Email sends
   - Verify button shows "Sending..." during operation
   - Verify button is disabled during send

4. **Success Flow**:
   - Email sends successfully
   - Success toast appears
   - Run status updates
   - Button disappears (status no longer draft)

5. **Error Handling**:
   - Simulate API error
   - Verify error toast appears
   - Verify button re-enables
   - Verify user can try again

### Delete Button Feature

**Test Cases:**
1. **Button Visibility**:
   - All run cards have trash icon
   - Icon is subtle but visible
   - Icon turns red on hover

2. **Click Handling**:
   - Click trash → Confirmation opens, doesn't navigate
   - Click card elsewhere → Navigates to run details
   - Verify event propagation stopped

3. **Confirmation Dialog**:
   - Shows correct run name
   - Shows "cannot be undone" warning
   - Cancel closes dialog
   - Delete triggers deletion

4. **Deletion Flow**:
   - Delete confirmed → Run deleted
   - Success toast appears
   - Dashboard refreshes
   - Run disappears from list
   - Count statistics update

5. **Error Handling**:
   - Simulate API error
   - Error toast appears
   - Dialog closes
   - Run still visible (not deleted)

---

## Future Enhancements

### Approve & Send
- Add email preview in confirmation dialogs
- Show character count/length validation
- Add "Schedule Send" option (send later)
- Bulk send multiple drafts
- Send test email to yourself first

### Delete Buttons
- Bulk delete multiple runs
- "Undo" action after deletion (trash bin)
- Archive instead of delete
- Delete all runs in a campaign folder
- Keyboard shortcuts for delete

## Accessibility

### Approve & Send
- Button has icon + text label
- Clear focus states on buttons
- Dialogs have proper ARIA labels
- Keyboard navigation supported
- Step numbers help screen readers

### Delete Buttons
- Icon button has hover state
- Color change indicates danger
- Confirmation prevents mistakes
- Keyboard accessible (Tab + Enter)
- Clear visual feedback on interaction

