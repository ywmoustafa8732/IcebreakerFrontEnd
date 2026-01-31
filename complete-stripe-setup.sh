#!/bin/bash
# Complete setup: Kill port 3000, push Stripe code, pull, install, start

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🛑 Step 1: Killing process on port 3000..."
PID=$(lsof -ti:3000 2>/dev/null)
if [ ! -z "$PID" ]; then
    kill -9 $PID
    echo "✅ Killed process (PID: $PID)"
    sleep 2
else
    echo "✅ Port 3000 is already free"
fi

echo ""
echo "📤 Step 2: Adding Stripe files to git..."
git add src/lib/stripe.ts
git add src/app/api/stripe/
git add src/app/\(protected\)/pricing/
git add src/app/payment/
git add package.json
git add STRIPE_SETUP.md
git add src/components/core/side-nav.tsx
git add src/components/core/nav-bar.tsx
git add *.sh

echo ""
echo "💾 Step 3: Committing Stripe integration..."
git commit -m "feat: Add Stripe payment integration

- Add Stripe checkout and webhook API routes
- Add pricing page with subscription plans (Free, Pro, Enterprise)
- Add payment success/cancel pages
- Add Stripe packages to dependencies
- Add navigation links to pricing page
- Include setup documentation and scripts"

echo ""
echo "🚀 Step 4: Pushing to GitHub..."
git push origin main

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Failed to push. You may need to pull first or resolve conflicts."
    echo "   Run: git pull origin main --rebase"
    exit 1
fi

echo ""
echo "📥 Step 5: Pulling fresh code..."
git pull origin main

echo ""
echo "📦 Step 6: Installing dependencies..."
npm install

echo ""
echo "🚀 Step 7: Starting dev server on port 3000..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Server will start at: http://localhost:3000"
echo "  📍 Pricing page: http://localhost:3000/pricing"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev


