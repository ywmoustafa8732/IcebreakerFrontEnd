#!/bin/bash
# Kill dev servers and pull fresh code from GitHub

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🛑 Stopping all dev servers on ports 3000, 3001, 3002..."

# Kill processes on port 3000
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    kill -9 $(lsof -ti:3000) 2>/dev/null
    echo "✓ Killed process on port 3000"
fi

# Kill processes on port 3001
if lsof -Pi :3001 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    kill -9 $(lsof -ti:3001) 2>/dev/null
    echo "✓ Killed process on port 3001"
fi

# Kill processes on port 3002
if lsof -Pi :3002 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    kill -9 $(lsof -ti:3002) 2>/dev/null
    echo "✓ Killed process on port 3002"
fi

echo ""
echo "📥 Stashing local changes..."
git stash push -m "Stashed before pull - $(date)"

echo ""
echo "🔄 Pulling latest code from GitHub..."
git fetch origin
git pull origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Code pulled successfully!"
    echo ""
    echo "📦 Installing/updating dependencies..."
    npm install
    
    echo ""
    echo "🚀 Starting dev server on port 3000..."
    echo ""
    npm run dev
else
    echo ""
    echo "❌ Failed to pull code. Check the error above."
fi


