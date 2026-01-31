#!/bin/bash
# Fix Stripe package, kill port 3000, install, and start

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
echo "📦 Step 2: Removing node_modules and package-lock.json..."
rm -rf node_modules package-lock.json

echo ""
echo "📦 Step 3: Installing dependencies with correct Stripe versions..."
npm install

echo ""
echo "🚀 Step 4: Starting dev server on port 3000..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Server will start at: http://localhost:3000"
echo "  📍 Pricing page: http://localhost:3000/pricing"
echo "  📍 Or click 'Pricing' in the side menu"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev


