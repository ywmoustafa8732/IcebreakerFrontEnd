#!/bin/bash
# Kill process on port 3000

echo "🛑 Killing process on port 3000..."

PID=$(lsof -ti:3000 2>/dev/null)
if [ ! -z "$PID" ]; then
    kill -9 $PID
    echo "✅ Killed process (PID: $PID)"
    sleep 1
else
    echo "✅ Port 3000 is already free"
fi


