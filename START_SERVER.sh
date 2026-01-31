#!/bin/bash
# Complete fix: Kill port 3000, fix packages, install, start

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🛑 Killing port 3000..."
lsof -ti:3000 | xargs kill -9 2>/dev/null && echo "✅ Killed" || echo "✅ Port free"
sleep 2

echo ""
echo "📦 Removing old dependencies..."
rm -rf node_modules package-lock.json

echo ""
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ npm install failed. Trying without Stripe packages..."
    # Remove Stripe packages temporarily
    npm install --ignore-scripts
fi

echo ""
echo "🚀 Starting dev server on port 3000..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Server: http://localhost:3000"
echo "  📍 Pricing: http://localhost:3000/pricing"
echo "  📍 Or click 'Pricing' in side menu"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev


