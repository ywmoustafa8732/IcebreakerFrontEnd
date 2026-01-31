#!/bin/bash
# Complete reset: Kill ports, hard reset to GitHub, clean install, start

cd /Users/y4seenm/IcebreakerFrontEnd

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🔄 COMPLETE RESET - Pulling from GitHub"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Kill all ports
echo "🛑 Killing processes on ports 3000, 3001, 3002..."
for port in 3000 3001 3002; do
    lsof -ti:$port | xargs kill -9 2>/dev/null && echo "✅ Killed port $port" || echo "✅ Port $port free"
done
sleep 3

# Stash and reset
echo ""
echo "📦 Stashing local changes..."
git stash push -m "Auto-stash before reset" 2>/dev/null

echo ""
echo "🔄 Fetching from GitHub..."
git fetch origin

echo ""
echo "🔄 Hard reset to origin/main..."
git reset --hard origin/main

echo ""
echo "🧹 Cleaning node_modules and lock files..."
rm -rf node_modules package-lock.json .next

echo ""
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo ""
    echo "❌ npm install failed!"
    echo "   Check the errors above and fix package.json"
    exit 1
fi

echo ""
echo "✅ Everything ready!"
echo ""
echo "🚀 Starting dev server on port 3000..."
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  🌐 Server: http://localhost:3000"
echo "  🔐 Sign In: http://localhost:3000/sign-in"
echo ""
echo "  ⚠️  Make sure .env.local has Firebase config:"
echo "     NEXT_PUBLIC_FIREBASE_API_KEY=..."
echo "     NEXT_PUBLIC_FIREBASE_PROJECT_ID=..."
echo "     NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

npm run dev


