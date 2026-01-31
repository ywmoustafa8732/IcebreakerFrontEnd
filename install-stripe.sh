#!/bin/bash
# Install Stripe dependencies

cd /Users/y4seenm/IcebreakerFrontEnd

echo "📦 Installing Stripe packages..."
npm install @stripe/stripe-js @stripe/react-stripe-js stripe

echo ""
echo "✅ Stripe packages installed!"
echo ""
echo "📝 Next steps:"
echo "1. Add Stripe keys to .env.local:"
echo "   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_..."
echo "   STRIPE_SECRET_KEY=sk_test_..."
echo "2. Restart the dev server"


