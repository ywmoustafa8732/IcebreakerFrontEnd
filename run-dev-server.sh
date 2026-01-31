#!/bin/bash
# Complete script to run dev server on port 3000

cd /Users/y4seenm/IcebreakerFrontEnd

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🚀 Starting IceBreaker Dev Server"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Step 1: Kill port 3000
echo "🛑 Step 1: Killing processes on port 3000..."
PIDS=$(lsof -ti:3000 2>/dev/null)
if [ ! -z "$PIDS" ]; then
    echo "$PIDS" | xargs kill -9 2>/dev/null
    echo "✅ Killed processes on port 3000"
    sleep 2
else
    echo "✅ Port 3000 is free"
fi

# Step 2: Install dependencies
echo ""
echo "📦 Step 2: Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo ""
    echo "⚠️  npm install had warnings, but continuing..."
fi

# Step 3: Start server
echo ""
echo "🚀 Step 3: Starting dev server..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Server will start at: http://localhost:3000"
echo ""
echo "  📍 Available pages:"
echo "     • Home: http://localhost:3000"
echo "     • Pricing: http://localhost:3000/pricing"
echo "     • Dashboard: http://localhost:3000/dashboard"
echo "     • Drafts: http://localhost:3000/drafts"
echo ""
echo "  💡 Pricing page is in the side menu navigation"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev


