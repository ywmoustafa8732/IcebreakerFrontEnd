#!/bin/bash
# Kill port 3000, install, start - everything in one go

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🛑 Killing port 3000..."
lsof -ti:3000 | xargs kill -9 2>/dev/null && sleep 2 || true

echo "📦 Installing dependencies..."
npm install

echo "🚀 Starting server on port 3000..."
npm run dev


