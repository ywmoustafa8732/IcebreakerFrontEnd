#!/bin/bash
# Complete reset: Kill ports, stash changes, pull from GitHub, install, start

cd /Users/y4seenm/IcebreakerFrontEnd

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🔄 Complete Reset - Pulling from GitHub"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Step 1: Kill all dev servers
echo "🛑 Step 1: Killing all processes on ports 3000, 3001, 3002..."
for port in 3000 3001 3002; do
    PIDS=$(lsof -ti:$port 2>/dev/null)
    if [ ! -z "$PIDS" ]; then
        echo "$PIDS" | xargs kill -9 2>/dev/null
        echo "✅ Killed processes on port $port"
    fi
done
sleep 2

# Step 2: Stash all local changes
echo ""
echo "📦 Step 2: Stashing local changes..."
git stash push -m "Stashed before reset - $(date +%Y-%m-%d_%H-%M-%S)" 2>/dev/null
echo "✅ Changes stashed"

# Step 3: Reset to match remote
echo ""
echo "🔄 Step 3: Resetting to match GitHub..."
git fetch origin
git reset --hard origin/main
echo "✅ Reset to origin/main"

# Step 4: Clean install
echo ""
echo "📦 Step 4: Cleaning and installing dependencies..."
rm -rf node_modules package-lock.json
npm install

if [ $? -ne 0 ]; then
    echo ""
    echo "⚠️  npm install had issues. Check errors above."
    exit 1
fi

# Step 5: Start server
echo ""
echo "🚀 Step 5: Starting dev server on port 3000..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✅ Server starting at: http://localhost:3000"
echo ""
echo "  📍 Pages:"
echo "     • Home: http://localhost:3000"
echo "     • Sign In: http://localhost:3000/sign-in"
echo "     • Dashboard: http://localhost:3000/dashboard"
echo ""
echo "  🔍 If sign-in doesn't work, check:"
echo "     • Firebase config in .env.local"
echo "     • Google OAuth credentials"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev


