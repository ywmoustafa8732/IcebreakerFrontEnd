#!/bin/bash
# Pull latest code from GitHub repository

cd /Users/y4seenm/IcebreakerFrontEnd

echo "📥 Pulling latest code from repository..."
echo ""

# Check if there are uncommitted changes
if [ -n "$(git status --porcelain)" ]; then
  echo "⚠️  Warning: You have uncommitted changes!"
  echo "   Stashing them temporarily..."
  git stash push -m "Stashed before pull - $(date)"
fi

echo "🔄 Fetching latest changes..."
git fetch origin

echo "📥 Pulling from main branch..."
git pull origin main

if [ $? -eq 0 ]; then
  echo ""
  echo "✅ Successfully pulled latest code!"
  
  # Check if there were stashed changes
  if [ -n "$(git stash list | grep 'Stashed before pull')" ]; then
    echo ""
    echo "📦 You had uncommitted changes that were stashed."
    echo "   To restore them, run: git stash pop"
  fi
  
  echo ""
  echo "📦 Installing/updating dependencies..."
  npm install
  
  echo ""
  echo "✅ Done! Your code is up to date."
else
  echo ""
  echo "❌ Failed to pull. There may be conflicts."
  echo "   Check the error messages above."
fi


