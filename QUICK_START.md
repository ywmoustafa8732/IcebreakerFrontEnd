# Quick Start Guide

## 🚀 Reset and Start Dev Server on Port 3000

### Option 1: Use the Script (Recommended)

```bash
cd /Users/y4seenm/IcebreakerFrontEnd
chmod +x reset-dev-server.sh
./reset-dev-server.sh
```

This script will:
1. ✅ Kill all dev servers on ports 3000, 3001, 3002
2. ✅ Stash your local changes
3. ✅ Pull latest code from GitHub
4. ✅ Install dependencies
5. ✅ Start dev server on port 3000

### Option 2: Manual Steps

```bash
cd /Users/y4seenm/IcebreakerFrontEnd

# 1. Kill existing dev servers
lsof -ti:3000,3001,3002 | xargs kill -9 2>/dev/null

# 2. Stash local changes
git stash push -m "Stashed before pull"

# 3. Pull from GitHub
git fetch origin
git pull origin main

# 4. Install dependencies
npm install

# 5. Start dev server on port 3000
npm run dev
```

## 🌐 Access the App

Once the server starts, open:
- **http://localhost:3000**

## 📝 Notes

- The dev server is configured to always use port 3000
- If port 3000 is busy, the script will kill the process using it
- All local changes are stashed before pulling (you can restore with `git stash pop`)

## 🔧 Troubleshooting

### Port 3000 Still in Use

```bash
# Find what's using port 3000
lsof -i:3000

# Kill it manually
kill -9 <PID>
```

### Git Conflicts

If you have conflicts after pulling:
```bash
git status
# Resolve conflicts, then:
git add .
git commit -m "Resolved conflicts"
```

### Dependencies Issues

```bash
rm -rf node_modules package-lock.json
npm install
```


