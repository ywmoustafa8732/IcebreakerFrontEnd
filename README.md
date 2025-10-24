# Ice Breaker

Ice Breaker is a Next.js 14 + Firebase + Google API application that automates academic outreach. Upload résumés, parse them with OpenAI, craft targeted outreach emails, and send or stage Gmail drafts once compliance teams approve.

## Features

- Google Sign-In via Firebase Authentication with session cookies for server routes
- Firestore-backed data for users, outreach runs, drafts, and approval workflows
- Firebase Storage résumé uploads with OpenAI-powered parsing and enrichment
- Gmail API integration with enforced human approval before send and per-user rate limits
- shadcn/ui + Tailwind CSS interface for dashboards, templates, and candidate management
- Type-safe services, API routes, and React Query hooks ready for Vercel deployment

## Project Structure

- `src/app/(public)/intro` – marketing/intro screen leading to sign-in
- `src/app/(auth)/sign-in` – Firebase Google authentication flow
- `src/app/(protected)` – authenticated dashboard, runs, drafts, new run, and settings pages
- `src/components` – UI, dashboard, resume, drafts, settings, and core layout components
- `src/lib` – Firebase, Google OAuth, OpenAI, rate limiting, and utilities
- `src/services` – domain logic for runs, drafts, emails, resumes
- `src/app/api` – Firebase-secured API routes for users, runs, drafts, templates

## Environment Setup

1. Copy `.env.local.example` to `.env.local` and populate Firebase, Google, and OpenAI credentials.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Visit `http://localhost:3000/intro` to start the flow.

## Firebase Local Development

To use emulators, set `NEXT_PUBLIC_FIREBASE_EMULATOR_HOST=localhost` and JSON ports (e.g. `{ "auth": 9099, "firestore": 8080, "storage": 9199 }`) in `.env.local`. The client automatically connects when these values are set.

## Deployment

- Configure Firebase web app credentials and service account secrets in Vercel Environment Variables.
- Set Google OAuth redirect to `https://your-domain.com/api/auth/callback/google` and Gmail sender approvals.
- Trigger `npm run build` for production; the project is optimized for Next.js App Router hosting on Vercel.
