# IceBreaker - Dual UI System Documentation

## 🎯 Overview

IceBreaker now features **two completely separate user interfaces**, each designed for a specific workflow. Think of it as two apps in one platform.

## 🌐 UI #1: Social & Discovery (LinkedIn/Instagram Style)

### Design Philosophy
Casual, mobile-first, social media experience for networking and discovery.

### Pages Using This UI:
- `/discover` - Main feed
- `/connect/[userId]` - Message someone
- Redirects from `/profiles` → `/discover`

### Visual Characteristics:

**Layout:**
- No side navigation bar
- Fixed top header with logo, search, profile avatar
- Center-aligned feed (max-width: 672px)
- Mobile bottom navigation (Discover, Messages, Profile)
- Desktop floating sidebar with quick actions

**Design Elements:**
- Gradient backgrounds (`from-background to-muted/20`)
- Rounded profile avatars with gradient fallbacks
- Hashtag-style interest tags (`#machinelearning`)
- Social action bar (Message, Like, Bookmark)
- Feed-style card layout
- Pill-shaped filter buttons
- Inline dialogs and modals

**Color Scheme:**
- Primary: Blue gradients (`blue-500` to `purple-600`)
- Accents: Social media style (heart red, bookmark yellow)
- Backgrounds: Soft gradients and blurred backdrops

**Typography:**
- Casual, friendly tone
- Larger avatars (h-14, h-24)
- Emphasis on names and taglines
- Post-like content blocks

### Key Features:

**Feed Layout:**
```
┌─────────────────────────┐
│  [IB] Discover  [🔍][💬][👤] │ ← Fixed header
├─────────────────────────┤
│                         │
│  ┌─────────────────┐   │
│  │ Avatar + Name    │   │
│  │ School • Level   │   │
│  │                  │   │ ← Profile card
│  │ Description...   │   │
│  │ #tags #interests │   │
│  │ [💬][❤️][🔖]    │   │
│  └─────────────────┘   │
│                         │
│  ┌─────────────────┐   │
│  │ Another profile  │   │
│  └─────────────────┘   │
│                         │
└─────────────────────────┘
│  [🔍] [💬] [👤]         │ ← Bottom nav (mobile)
└─────────────────────────┘
```

**Interactions:**
- Tap avatar/name to view full profile
- Tap "Connect" for inline message dialog
- Tap hashtags to filter by that interest
- Swipe navigation on mobile
- Infinite scroll (future)

### Navigation:

**Desktop:**
- Top: Logo, Search, Icons (Messages, Profile)
- Right sidebar: Quick actions card

**Mobile:**
- Top: Logo, Search, Icons
- Bottom: Discover, Messages, Profile tabs

## 🛠️ UI #2: Professional Tool (Dashboard Style)

### Design Philosophy
Professional, desktop-first, tool-oriented interface for email outreach.

### Pages Using This UI:
- `/dashboard` - Navigation hub
- `/new` - Create run
- `/drafts` - Manage emails
- `/runs/[id]` - Email details
- `/profile` - Edit your profile
- `/messages` - Full messaging
- `/settings` - App settings

### Visual Characteristics:

**Layout:**
- Full AppShell wrapper
- Fixed left sidebar navigation
- Top navbar with user dropdown
- Wide content area
- Structured grids and tables

**Design Elements:**
- Clean cards with borders
- Status badges (Draft, Sent, Approved)
- Form inputs and textareas
- Action buttons (Edit, Send, Delete)
- Data tables and lists
- Professional spacing

**Color Scheme:**
- Primary: Brand colors (calm, professional)
- Accents: Status indicators (green, yellow, red)
- Backgrounds: Card-based with subtle borders

**Typography:**
- Professional, clear headings
- Smaller, denser text for data
- Monospace for emails
- Structured hierarchies

### Key Features:

**Dashboard Layout:**
```
┌─────┬───────────────────────┐
│  N  │  NavBar [Avatar ▼]   │ ← Top bar
│  A  ├───────────────────────┤
│  V  │                       │
│     │  Dashboard Content    │
│  B  │  ┌─────┐ ┌─────┐     │ ← Cards
│  A  │  │Card1│ │Card2│     │
│  R  │  └─────┘ └─────┘     │
│     │                       │
│  ↓  │  [Table of runs...]  │ ← Data
│     │                       │
└─────┴───────────────────────┘
```

**Interactions:**
- Click to navigate pages
- Forms for data entry
- Modals for confirmations
- Inline editing
- Drag and drop (future)

### Navigation:

**Left Sidebar:**
- Dashboard
- My Profile
- Discover (switches to UI #1)
- Messages
- New Run
- Drafts
- Settings

**Top Right:**
- User avatar dropdown
- Sign out

## 🔄 Switching Between UIs

### From Tool → Social:
1. Click "Discover" in sidebar
2. UI switches to social media feed
3. No sidebar, shows Instagram-style layout

### From Social → Tool:
1. Click any tool feature (Dashboard, New Run, Drafts)
2. UI switches to professional dashboard
3. Sidebar appears, structured layout

### Landing Page:
- **Blue Button** ("Start Networking") → Social UI (`/discover`)
- **Purple Button** ("Use AI Tool") → Tool UI (`/new`)

## 📊 Comparison Table

| Feature | Social UI | Tool UI |
|---------|-----------|---------|
| **Navigation** | Top + Bottom bars | Side + Top bars |
| **Layout** | Feed (single column) | Grid/Table (multi-column) |
| **Style** | Casual, Instagram-like | Professional, dashboard |
| **Colors** | Blue/purple gradients | Brand colors, status |
| **Mobile** | Bottom navigation | Drawer menu |
| **Avatars** | Large, prominent | Small, functional |
| **Actions** | Like, Save, Message | Edit, Send, Delete |
| **Content** | Profile cards | Data tables |
| **Primary Use** | Discovery, networking | Email creation, management |

## 🎨 Design Tokens

### Social UI Colors:
```css
Primary: bg-gradient-to-br from-blue-500 to-purple-600
Actions: text-blue-600 (message), text-red-600 (like)
Background: bg-gradient-to-b from-background to-muted/20
Cards: hover:shadow-md
```

### Tool UI Colors:
```css
Primary: bg-primary (brand color)
Status: bg-green-500 (sent), bg-yellow-500 (draft)
Background: bg-background
Cards: border-border, bg-card
```

## 🚀 User Journeys

### Social Discovery Journey:
1. Land on `/intro`
2. Click "Start Networking" (blue)
3. Enter `/discover` (social feed UI)
4. Search people, filter by interests
5. Tap "Connect" on a profile
6. Send message in dialog
7. View conversation in `/messages`
8. Navigate via bottom bar (mobile) or top bar (desktop)

### Tool Workflow Journey:
1. Land on `/intro`
2. Click "Use AI Tool" (purple)
3. Enter `/new` (tool dashboard UI)
4. Upload resume
5. Search professors
6. Generate emails with AI
7. View in `/drafts`
8. Approve and send
9. Navigate via sidebar

## 📱 Responsive Behavior

### Social UI:
- **Mobile**: Bottom navigation, full-width feed
- **Tablet**: Centered feed, top navigation only
- **Desktop**: Centered feed + right sidebar for quick actions

### Tool UI:
- **Mobile**: Drawer navigation, stacked content
- **Tablet**: Collapsible sidebar, 2-column grids
- **Desktop**: Fixed sidebar, multi-column grids

## 🎯 Best Practices

### When to Use Social UI:
- User discovery and browsing
- Casual messaging and networking
- Profile viewing
- Interest-based exploration

### When to Use Tool UI:
- Email campaign creation
- Data management and tracking
- Profile editing (your own)
- Bulk operations
- Settings and configuration

## 🔮 Future Enhancements

### Social UI:
- [ ] Infinite scroll on feed
- [ ] Stories/highlights
- [ ] Reactions (beyond like)
- [ ] Share profiles
- [ ] Activity feed
- [ ] Notifications bell

### Tool UI:
- [ ] Bulk email operations
- [ ] Analytics dashboard
- [ ] Calendar integration
- [ ] Template library
- [ ] Team collaboration
- [ ] Export/import data

## 💡 Implementation Notes

### Shared Components:
- Button, Card, Avatar (styled differently in each UI)
- Toast notifications
- Firebase Auth (same for both)

### UI-Specific Components:
- Social: Message dialogs, Feed cards, Bottom nav
- Tool: Side nav, Data tables, Form wizards

### State Management:
- Social UI: Real-time updates, optimistic UI
- Tool UI: Polling, explicit save actions

## 📚 File Structure

```
src/app/(protected)/
├── discover/              ← Social UI
│   ├── layout.tsx        (no AppShell)
│   └── page.tsx          (Instagram-style)
├── connect/[userId]/      ← Social UI
│   └── page.tsx          (Profile view + message)
├── new/                   ← Tool UI
│   └── page.tsx          (uses AppShell)
├── drafts/                ← Tool UI
│   └── page.tsx          (uses AppShell)
├── dashboard/             ← Tool UI
│   └── page.tsx          (uses AppShell)
└── ...
```

---

**Result:** Two distinct, purpose-built interfaces that provide optimal experiences for their respective workflows while sharing the same underlying platform.
