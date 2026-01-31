#!/bin/bash
# Push Stripe code to GitHub

cd /Users/y4seenm/IcebreakerFrontEnd

echo "📤 Pushing Stripe integration to GitHub..."
echo ""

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
git commit -m "feat: Add Stripe payment integration

- Add Stripe checkout and webhook API routes
- Add pricing page with subscription plans
- Add payment success/cancel pages
- Add Stripe packages to dependencies
- Add navigation links to pricing page
- Include setup documentation"

# Push to GitHub
echo ""
echo "🚀 Pushing to GitHub..."
git push origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Stripe code pushed to GitHub successfully!"
    echo ""
    echo "📥 To pull it on another machine, run:"
    echo "   git pull origin main"
else
    echo ""
    echo "❌ Failed to push. Check the error above."
fi


