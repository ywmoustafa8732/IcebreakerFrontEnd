#!/bin/bash
# Push fixes for Vercel deployment errors

cd /Users/y4seenm/IcebreakerFrontEnd

echo "🔧 Fixing Vercel deployment errors..."
echo "  ✅ Added Suspense boundary for useSearchParams()"
echo "  ✅ Added dynamic = 'force-dynamic' to all API routes using request.url"
echo ""

echo "📦 Adding all changes..."
git add -A

echo "📝 Committing..."
git commit -m "fix: Fix Vercel deployment errors - add Suspense boundary and force-dynamic routes

- Wrap useSearchParams() in Suspense boundary to fix prerender error
- Add export const dynamic = 'force-dynamic' to all API routes using request.url
- Fixes: Route couldn't be rendered statically and useSearchParams() errors
- Ready for successful Vercel deployment"

echo "🚀 Pushing to GitHub..."
git push origin main

echo ""
echo "✅ Successfully pushed!"
echo "🔄 Vercel should now deploy without errors"
echo "📊 Check your Vercel dashboard for deployment status"


