#!/bin/bash
# Final script to kill port 3000, install, and start server

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🛑 Step 1: Killing all processes on port 3000..."
for pid in $(lsof -ti:3000 2>/dev/null); do
    kill -9 $pid 2>/dev/null
    echo "✅ Killed process $pid"
done
sleep 2

echo ""
echo "📦 Step 2: Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo ""
    echo "⚠️  npm install had issues. Continuing anyway..."
fi

echo ""
echo "🚀 Step 3: Starting dev server on port 3000..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Server will be at: http://localhost:3000"
echo "  📍 Pricing page: http://localhost:3000/pricing"
echo "  📍 Dashboard: http://localhost:3000/dashboard"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev


