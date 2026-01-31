# Push to GitHub for Vercel Deployment

## Quick Push Commands

Run these commands in your terminal from the `/Users/y4seenm/IcebreakerFrontEnd` directory:

```bash
cd /Users/y4seenm/IcebreakerFrontEnd

# Check what files have changed
git status

# Add all changes
git add .

# Commit with a descriptive message
git commit -m "feat: Add decline button, improve duplicate detection, fix Gmail connection, ensure 10 professors always generated

- Add Decline button next to Generate Email for each professor
- Improve duplicate detection to handle name variations (e.g., 'Frank J. Doyle' vs 'Frank J. Doyle III')
- Fix Gmail connection status check to handle expired tokens
- Ensure professor generation always finds 10 professors (fills with broader searches if needed)
- Update both frontend and backend duplicate checking logic
- Update .gitignore to exclude nested directories and unnecessary files"

# Push to GitHub (this will trigger Vercel deployment)
git push origin main
```

## What Changed

1. **Decline Button**: Added a "Decline" button next to "Generate Email" for each professor
2. **Duplicate Detection**: Improved to handle name variations like "Frank J. Doyle" vs "Frank J. Doyle III"
3. **Gmail Connection**: Fixed to properly handle expired tokens
4. **Professor Generation**: Always generates 10 professors, filling with broader searches if needed
5. **Gitignore**: Updated to exclude nested `IcebreakerFrontEnd/` directory and other unnecessary files

## After Pushing

Once you push to GitHub, Vercel should automatically detect the changes and start a new deployment. You can check the deployment status in your Vercel dashboard.

## Troubleshooting

If Vercel deployment fails:
1. Check the Vercel dashboard for error messages
2. Ensure all environment variables are set in Vercel
3. Check that the build command is correct: `npm run build`
4. Verify that the root directory is set correctly in Vercel project settings


