#!/bin/bash
# Complete reset: kill port 3000, pull from GitHub, install deps, start server

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🛑 Step 1: Killing process on port 3000..."
PID=$(lsof -ti:3000 2>/dev/null)
if [ ! -z "$PID" ]; then
    kill -9 $PID
    echo "✓ Killed process (PID: $PID)"
    sleep 2
else
    echo "✓ Port 3000 is already free"
fi

echo ""
echo "📥 Step 2: Stashing local changes..."
git stash push -m "Stashed before pull - $(date +%Y-%m-%d_%H-%M-%S)" 2>/dev/null

echo ""
echo "🔄 Step 3: Pulling latest code from GitHub..."
git fetch origin
git pull origin main

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ Failed to pull code. Check for conflicts."
    exit 1
fi

echo ""
echo "✅ Code pulled successfully!"
echo ""
echo "📦 Step 4: Installing dependencies..."
npm install

echo ""
echo "🚀 Step 5: Starting dev server on port 3000..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Dev server starting at: http://localhost:3000"
echo "  📍 Pricing page: http://localhost:3000/pricing"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev


