# Firestore Indexes Required

## Messages Index (Required for Messaging Feature)

The messaging system requires a composite index to query messages efficiently.

### Quick Setup

**Click this auto-generated link** to create the index automatically:

```
https://console.firebase.google.com/v1/r/project/icebreaker-a1b77/firestore/databases/icebreaker/indexes?create_composite=ClJwcm9qZWN0cy9pY2VicmVha2VyLWExYjc3L2RhdGFiYXNlcy9pY2VicmVha2VyL2NvbGxlY3Rpb25Hcm91cHMvbWVzc2FnZXMvaW5kZXhlcy9fEAEaDgoKcmVjZWl2ZXJJZBABGg0KCXRpbWVzdGFtcBACGgwKCF9fbmFtZV9fEAI
```

### Manual Setup

If the link doesn't work:

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select project: **icebreaker-a1b77**
3. Go to **Firestore Database** → **Indexes** tab
4. Click **Create Index**
5. Configure:
   - **Collection ID:** `messages`
   - **Fields:**
     - Field: `receiverId`, Order: **Ascending**
     - Field: `timestamp`, Order: **Descending**
   - **Query scope:** Collection
6. Click **Create**
7. Wait 2-5 minutes for index to build

### Verification

Once created, the index will allow:
- Fast queries for messages by receiver
- Sorted by most recent first
- Efficient pagination

You'll know it's working when:
- No more "requires an index" errors in logs
- Messages page loads without errors
- Messages appear in chronological order

---

## Additional Indexes (Future)

### Conversations Index (for threaded messaging)

**Collection:** `conversations`
**Fields:**
- `participants` (Array contains)
- `lastMessageAt` (Descending)

This will be needed if you implement conversation threads.

---

**Status:** Index creation is pending. Click the link above to create it now!

