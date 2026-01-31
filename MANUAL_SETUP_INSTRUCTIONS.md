# Manual Setup Instructions

Since terminal commands are having issues, follow these steps manually:

## Step 1: Kill Port 3000

Open Terminal and run:
```bash
cd /Users/y4seenm/IcebreakerFrontEnd
lsof -ti:3000 | xargs kill -9
```

Or use Activity Monitor to find and kill the Node.js process using port 3000.

## Step 2: Push Stripe Code to GitHub

```bash
cd /Users/y4seenm/IcebreakerFrontEnd

# Add Stripe files
git add src/lib/stripe.ts
git add src/app/api/stripe/
git add src/app/\(protected\)/pricing/
git add src/app/payment/
git add package.json
git add STRIPE_SETUP.md
git add src/components/core/side-nav.tsx
git add src/components/core/nav-bar.tsx

# Commit
git commit -m "feat: Add Stripe payment integration"

# Push
git push origin main
```

## Step 3: Pull and Start Server

```bash
# Pull latest (should include Stripe now)
git pull origin main

# Install dependencies
npm install

# Start server
npm run dev
```

## Step 4: Access Pricing Page

Once server is running:
- Go to: http://localhost:3000/pricing
- Or click "Pricing" in the side navigation menu

## If Stripe Code Still Not Showing

The Stripe files exist locally at:
- `src/lib/stripe.ts`
- `src/app/api/stripe/create-checkout/route.ts`
- `src/app/api/stripe/webhook/route.ts`
- `src/app/(protected)/pricing/page.tsx`
- `src/app/payment/success/page.tsx`
- `src/app/payment/cancel/page.tsx`

If they're not in the repo, push them using Step 2 above.


