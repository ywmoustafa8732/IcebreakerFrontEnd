#!/bin/bash
# Check if dev server is running

echo "🔍 Checking dev server status..."
echo ""

# Check if port 3000 is in use
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "✅ Dev server is running on http://localhost:3000"
    echo ""
    echo "🌐 Open your browser and visit:"
    echo "   http://localhost:3000"
    echo ""
    echo "📊 To view server logs, check the terminal where 'npm run dev' is running"
else
    echo "⏳ Dev server is not running on port 3000"
    echo ""
    echo "🚀 To start it, run:"
    echo "   npm run dev"
fi


