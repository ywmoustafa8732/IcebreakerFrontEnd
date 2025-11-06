# IceBreaker - Complete UI Separation Guide

## 🎯 Mission: Research Collaboration Platform

IceBreaker is built **exclusively for academic research collaboration**. It provides two completely independent workflows for different research networking needs.

---

## 🏠 Landing Page (Entry Point)

**URL:** `/intro`

**Purpose:** Choose your workflow

### Two Completely Separate Pathways:

```
┌─────────────────────────────────────────────────┐
│                                                 │
│     🔵 Research Network    🟣 Outreach Tool    │
│     ──────────────────     ─────────────────   │
│                                                 │
│     • Find researchers     • AI email gen      │
│     • Message peers        • Search profs      │
│     • Build network        • Send via Gmail    │
│     • Profile sharing      • Track campaigns   │
│                                                 │
│     [Join Network] ──→    [Use Tool] ──→       │
│           ↓                      ↓              │
│      SOCIAL UI              TOOL UI             │
│                                                 │
└─────────────────────────────────────────────────┘
```

---

## 🔵 SOCIAL UI: Research Network

### Philosophy
*"A social network for researchers"*

### Pages (Standalone UI - NO Tool Features)
- `/discover` - Feed of researcher profiles
- `/profile` - Edit your profile
- `/connect/[userId]` - Send ice breaker
- `/messages` - Conversations

### What You See

**Navigation:**
```
┌──────────────────────────────────┐
│ [IB] Discover  [🔍] [💬] [👤]    │ ← Top bar
└──────────────────────────────────┘

Mobile bottom bar:
┌──────────────────────────────────┐
│  [🔍]      [💬]       [👤]       │
│ Discover Messages  Profile       │
└──────────────────────────────────┘
```

**NO SIDEBAR** - Clean feed experience

**Feed Layout:**
- Instagram-style cards
- Large profile avatars
- Research descriptions
- Hashtag interest tags
- Social actions (Message, Like, Save)

### Features Available
✅ Search researchers by name, school, interests
✅ Filter by research areas
✅ View detailed profiles
✅ Send direct messages
✅ Edit your own profile
✅ Track conversations
✅ Hashtag navigation

### Features NOT Available
❌ Email campaign creation
❌ Resume upload
❌ Professor search tools
❌ AI email generation
❌ Draft management
❌ Gmail integration
❌ Campaign tracking

### Visual Style
- **Colors:** Blue/purple gradients
- **Layout:** Single column feed
- **Avatars:** Large, gradient backgrounds
- **Tags:** Hashtag style (#ai #ml)
- **Navigation:** Top + Bottom bars
- **Feel:** Instagram + LinkedIn

---

## 🟣 TOOL UI: Academic Outreach

### Philosophy
*"Professional email outreach automation"*

### Pages (Professional UI - NO Social Features)
- `/dashboard` - Campaign overview
- `/new` - Create email run
- `/drafts` - Email management
- `/runs/[id]` - Email editor
- `/settings` - Preferences

### What You See

**Navigation:**
```
┌──────┬─────────────────────────────┐
│      │ [IB]          [Avatar ▼]    │ ← Top bar
│ D    ├─────────────────────────────┤
│ A    │                             │
│ S    │   Dashboard Content         │
│ H    │                             │
│ B    │   [Campaign Stats]          │
│ O    │                             │
│ A    │   [Action Cards]            │
│ R    │                             │
│ D    │                             │
│      │                             │
│ N    │                             │
│ E    │                             │
│ W    │                             │
│      │                             │
│ D    │                             │
│ R    │                             │
│ A    │                             │
│ F    │                             │
│ T    │                             │
│ S    │                             │
│      │                             │
└──────┴─────────────────────────────┘
```

**SIDEBAR** - Always visible

**Dashboard Layout:**
- Stats cards (Total, Drafts, Sent)
- Action buttons (New Campaign, View Drafts)
- Professional tables
- Form-based editors

### Features Available
✅ Upload resume/CV
✅ AI analyzes your background
✅ Search for professors
✅ Generate personalized emails
✅ Review and edit drafts
✅ Send via Gmail
✅ Track sent status
✅ Manage campaigns

### Features NOT Available
❌ Researcher profiles discovery
❌ Social networking
❌ Direct messaging
❌ Profile browsing
❌ Hashtag navigation
❌ Feed layouts
❌ Social actions

### Visual Style
- **Colors:** Purple accents, professional palette
- **Layout:** Multi-column grids
- **Avatars:** Small, functional
- **Tags:** Status badges (Draft, Sent)
- **Navigation:** Sidebar + Top bar
- **Feel:** Professional SaaS tool

---

## 🔀 Workflow Comparison

| Aspect | Social UI | Tool UI |
|--------|-----------|---------|
| **Purpose** | Network with peers | Email professors |
| **Target** | Fellow students/researchers | PIs and lab directors |
| **Style** | Casual, social media | Professional, business |
| **Navigation** | Top + Bottom bars | Sidebar + Top bar |
| **Layout** | Feed (1 column) | Grid (multi-column) |
| **Mobile** | Bottom tabs | Drawer menu |
| **Primary Action** | Message | Send email |
| **Data Input** | Profile form | Resume upload |
| **AI Use** | None | Email generation |
| **Communication** | Direct messages | Gmail integration |

---

## 🎯 Use Cases

### When to Use Social UI (Blue Path)

**Scenario 1:** Finding Collaboration Partners
- Browse researchers with similar interests
- Message potential collaborators
- Build your research network

**Scenario 2:** Exploring Research Communities
- See who's working on what
- Join conversations
- Share your research interests

**Target Users:**
- Students looking for research partners
- Researchers building their network
- Anyone wanting to connect with peers

---

### When to Use Tool UI (Purple Path)

**Scenario 1:** Applying to Research Labs
- Generate emails to 10+ professors
- Personalized based on your CV
- Track who you've contacted

**Scenario 2:** Fellowship/PhD Applications
- Systematic outreach campaigns
- AI-tailored emails
- Gmail send automation

**Target Users:**
- Students seeking research positions
- Applicants to PhD programs
- Anyone doing bulk academic outreach

---

## 📱 Mobile Experience

### Social UI Mobile
- Bottom navigation (Discover, Messages, Profile)
- Swipe between tabs
- Full-screen feed
- Inline dialogs
- Optimized for one-handed use

### Tool UI Mobile
- Hamburger menu (drawer)
- Full-screen forms
- Scroll-heavy workflows
- Desktop-optimized, mobile-responsive

---

## 🚀 Quick Start Guide

### First Time Setup

**Step 1:** Sign in at `/intro`

**Step 2:** Choose your primary need:

**Want to network?** → Click Blue button
- Set up your researcher profile
- Start browsing people
- Send messages

**Want to email professors?** → Click Purple button
- Upload your CV
- Search professors
- Generate emails

**Step 3:** Use that workflow!

**To switch workflows:**
- Click IceBreaker logo → Returns to landing
- Choose the other pathway button

---

## ✅ What's Completely Separated

### Social UI Has:
- Discover feed
- Profile editor
- Direct messaging
- No email tools
- No professor search
- No AI email generation

### Tool UI Has:
- Campaign dashboard
- Email generation
- Draft management
- No social feed
- No peer messaging
- No profile discovery

### They Share:
- Firebase authentication
- IceBreaker branding
- Same color theme system
- Landing page

---

## 🎊 Summary

**You now have TWO apps in one:**

1. **Research Network** (Blue)
   - Social media for researchers
   - LinkedIn meets Instagram
   - Casual networking

2. **Outreach Tool** (Purple)
   - Professional email automation
   - AI-powered campaigns
   - Academic applications

**Both built exclusively for research collaboration.**

Access either from the landing page. No confusion, no crossover!

---

*For technical details, see:*
- `DUAL_UI_SYSTEM.md`
- `DASHBOARD_REDESIGN_GUIDE.md`
- `MESSAGING_SYSTEM_TEST.md`
