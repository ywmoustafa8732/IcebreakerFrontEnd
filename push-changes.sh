#!/bin/bash

set -e  # Exit on error

cd /Users/y4seenm/IcebreakerFrontEnd

echo "=== Checking Git Status ==="
git status --short

echo ""
echo "=== Setting Remote URL ==="
git remote set-url origin https://github.com/ywmoustafa8732/IcebreakerFrontEnd.git

echo ""
echo "=== Adding All Changes ==="
git add -A

echo ""
echo "=== Staged Files ==="
git status --short

echo ""
echo "=== Committing Changes ==="
git commit -m "Remove new run section and implement email limit tracking based on subscription plans

- Deleted /new run page and removed all references
- Added email limit checks before generating professors and emails  
- Implemented subscription-based email tracking in Firebase
- Updated webhook to properly save subscription data
- Added email usage validation in analyze-resume and email/generate routes"

echo ""
echo "=== Pushing to GitHub ==="
git push origin main

echo ""
echo "=== SUCCESS: All changes pushed to GitHub! ==="
echo "Vercel should automatically deploy the changes."


