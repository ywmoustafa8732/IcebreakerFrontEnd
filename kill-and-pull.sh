#!/bin/bash
# Kill port 3000 and pull from GitHub

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🛑 Killing process on port 3000..."
PID=$(lsof -ti:3000 2>/dev/null)
if [ ! -z "$PID" ]; then
    kill -9 $PID
    echo "✓ Killed process (PID: $PID)"
    sleep 2
else
    echo "✓ Port 3000 is already free"
fi

echo ""
echo "📥 Pulling latest code from GitHub..."
git fetch origin
git pull origin main

echo ""
echo "✅ Done! Now run: npm run dev"


