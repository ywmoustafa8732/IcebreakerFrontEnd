# Dashboard Real-Time Statistics Update

## 🎯 What Changed

The Dashboard now displays **real-time statistics** and **actual recent candidates** from your Firestore database instead of mock/fake data.

## ✅ Features

### 1. **Pending Approvals Card**

**Before**:
```
Pending Approvals
2 drafts require approver review.
```

**After**:
```
Pending Approvals
[Large Number]
X drafts require review
```

- Shows actual count of runs with `status === "draft"` or `status === "approved"`
- Updates automatically when runs are approved or sent
- Large, prominent number display
- Proper pluralization (draft vs drafts)

### 2. **Emails Sent Card**

**Before**:
```
Emails Sent
18 emails sent this week (within rate limits).
```

**After**:
```
Emails Sent
[Large Number]
X emails sent successfully
```

- Shows actual count of runs with `status === "sent"`
- Updates when emails are sent via Gmail API
- Tracks total emails, not just "this week"
- Proper pluralization (email vs emails)

### 3. **Recent Candidates Table**

**Before**:
- Hardcoded mock professors (Dr. Alice Nguyen, Prof. Malik Rivera)
- Static data that never changed
- No connection to actual runs

**After**:
- Shows 5 most recent professors from actual runs
- Sorted by creation date (newest first)
- Displays:
  - **Professor Name**: From `professorName` field
  - **Email**: From `professorEmail` field (or "No email" if missing)
  - **Institution**: Extracted from `professorTitle` (e.g., "Stanford University")
  - **Status**: Mapped from run status
- Clickable rows → Navigate to run details page
- Empty state: "No candidates yet. Create your first run!"

### 4. **Status Mapping**

The dashboard maps Firestore run statuses to candidate table statuses:

| Run Status | Table Status | Badge Color | Meaning |
|-----------|-------------|-------------|---------|
| `draft` | `new` | Blue | Awaiting approval |
| `approved` | `approved` | Yellow | Approved, ready to send |
| `sent` | `contacted` | Green | Email has been sent |

## 🔄 Data Flow

```
User opens Dashboard
  ↓
Dashboard fetches user's runs from /api/templates?userId={uid}
  ↓
Calculate statistics:
  - pendingApprovals = runs where status is "draft" or "approved"
  - emailsSent = runs where status is "sent"
  ↓
Display numbers in cards
  ↓
Show 5 most recent professors in Recent Candidates table
  ↓
User clicks a candidate → Navigate to /runs/{runId}
```

## 📊 Example

If you have:
- 3 runs with `status: "draft"`
- 2 runs with `status: "approved"`
- 5 runs with `status: "sent"`

Dashboard will show:
```
┌─────────────────────┐  ┌─────────────────────┐
│ Pending Approvals   │  │ Emails Sent         │
│                     │  │                     │
│        5            │  │        5            │
│ drafts require      │  │ emails sent         │
│ review              │  │ successfully        │
└─────────────────────┘  └─────────────────────┘

Recent Candidates:
┌──────────────────────────────────────────────────────┐
│ Professor              Email           Institution   │
├──────────────────────────────────────────────────────┤
│ Dr. Sanghamitra Dutta  sanghamd@umd..  Maryland  [•]│
│ Dr. James Zou          No email        Stanford  [•]│
│ Dr. Junhua Ding        No email        N. Texas  [•]│
│ Dr. Michael Rodriguez  No email        UC Berke  [•]│
│ Dr. Lisa Wang          No email        USC       [•]│
└──────────────────────────────────────────────────────┘

Status Legend:
[•] Blue = Draft (new)
[•] Yellow = Approved
[•] Green = Sent (contacted)
```

## 🎨 UI Improvements

### Loading States
- Shows "Loading..." while fetching data
- Prevents layout shift during data load

### Empty States
- If no runs exist: "No candidates yet. Create your first run!"
- Encourages user to take action

### Clickable Rows
- Clicking any candidate row navigates to the run details page
- Easy access to edit, approve, or send emails

## 🔧 Technical Implementation

### Data Fetching
```typescript
const { data: runs = [], isLoading } = useQuery<Run[]>({
  queryKey: ["templates", user?.uid],
  queryFn: async () => {
    if (!user?.uid) return [];
    const response = await fetch(`/api/templates?userId=${user.uid}`);
    if (!response.ok) throw new Error("Failed to fetch runs");
    return response.json();
  },
  enabled: !!user?.uid,
});
```

### Statistics Calculation
```typescript
const pendingApprovals = runs.filter(
  run => run.status === "draft" || run.status === "approved"
).length;

const emailsSent = runs.filter(
  run => run.status === "sent"
).length;
```

### Recent Candidates
```typescript
const recentCandidates = runs
  .sort((a, b) => b.createdAt.seconds - a.createdAt.seconds)
  .slice(0, 5)
  .map(run => ({
    id: run.id,
    name: run.professorName || "Unknown Professor",
    email: run.professorEmail || "No email",
    institution: run.professorTitle?.split(",")[1]?.trim() || "Unknown",
    status: mapStatus(run.status)
  }));
```

## 🚀 Benefits

1. **Accurate Metrics**: Dashboard reflects actual state of your runs
2. **Real-Time Updates**: Statistics update as you create/approve/send emails
3. **Quick Access**: Click any recent candidate to view/edit the run
4. **User Feedback**: Clear empty states guide users who haven't created runs yet
5. **Professional Look**: Large, prominent numbers match modern dashboard UIs

## 📱 Responsive Design

- Desktop: 2-column grid for statistics cards
- Mobile: Single column, stacked cards
- Table is scrollable on small screens

## 🔮 Future Enhancements

Potential improvements:
1. Add date range filter (e.g., "emails sent this week")
2. Show charts/graphs of email send history
3. Display response rate (if professor replies)
4. Add quick actions (Approve/Send) directly from dashboard
5. Show upcoming follow-ups or scheduled sends
6. Add filters for Recent Candidates (by status, institution, etc.)
7. Export statistics to CSV/PDF

## 🧪 Testing

To test the dashboard:

1. **With No Runs**:
   - Open Dashboard
   - Should see "0" for both cards
   - Should see "No candidates yet" message

2. **With Draft Runs**:
   - Create a new run (don't approve yet)
   - Dashboard should show "1" pending approval
   - Run should appear in Recent Candidates with blue "new" badge

3. **After Approving**:
   - Go to Drafts → Approve a run
   - Dashboard still shows it in pending approvals (yellow "approved" badge)
   - Emails Sent stays at 0

4. **After Sending**:
   - Send an approved email
   - Pending Approvals count decreases by 1
   - Emails Sent count increases by 1
   - Run shows green "contacted" badge in Recent Candidates

5. **Recent Candidates Order**:
   - Create multiple runs
   - Most recently created should appear at the top

## 📋 Files Changed

- `/src/app/(protected)/dashboard/page.tsx` - Main dashboard component
  - Removed mock data
  - Added real data fetching with TanStack Query
  - Added statistics calculation
  - Added recent candidates mapping
  - Added loading and empty states

## 🔄 Migration Notes

- No breaking changes
- Old mock data completely replaced
- No database migrations needed
- Works with existing Firestore structure

