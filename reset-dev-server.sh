#!/bin/bash
# Complete reset: kill dev servers, pull from GitHub, start on port 3000

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🛑 Step 1: Stopping all dev servers..."
echo ""

# Kill processes on ports 3000, 3001, 3002
for port in 3000 3001 3002; do
    PID=$(lsof -ti:$port 2>/dev/null)
    if [ ! -z "$PID" ]; then
        kill -9 $PID 2>/dev/null
        echo "✓ Killed process on port $port (PID: $PID)"
    else
        echo "✓ Port $port is free"
    fi
done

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
echo "  Dev server will start at: http://localhost:3000"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Start dev server on port 3000
PORT=3000 npm run dev


