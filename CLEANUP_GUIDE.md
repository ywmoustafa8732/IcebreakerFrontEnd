# Repository Cleanup Guide

## Problem
There's old/unnecessary code in the GitHub repository that needs to be removed.

## Solution

### Step 1: Run the cleanup script
```bash
cd /Users/y4seenm/IcebreakerFrontEnd
chmod +x cleanup-repo.sh
./cleanup-repo.sh
```

### Step 2: Review what will be removed
```bash
git status
```

This will show you all files that will be removed from git tracking (but kept locally).

### Step 3: Commit the cleanup
```bash
git add -A
git commit -m "chore: Remove old network code, nested directories, and unnecessary files

- Remove nested IcebreakerFrontEnd/ directory
- Remove node/ binary directory  
- Remove temporary scripts
- Remove backup files
- Remove build artifacts"
```

### Step 4: Push to GitHub
```bash
git push origin main
```

## What Gets Removed

The cleanup script removes from git tracking (but keeps locally):

1. **Nested `IcebreakerFrontEnd/` directory** - Duplicate nested structure
2. **`node/` binary directory** - Large binary files that shouldn't be in repo
3. **Temporary scripts** - `push-to-github.sh`, `push-now.sh`, `cleanup-repo.sh`
4. **Backup files** - Any `.backup` files in the API routes
5. **Build artifacts** - `tsconfig.tsbuildinfo` and other build files

## What Stays

- All source code in `src/`
- All configuration files (`package.json`, `next.config.mjs`, etc.)
- Documentation files (`.md` files)
- Public assets
- Proper dependencies

## After Cleanup

After pushing, your GitHub repository will be clean and only contain:
- Current IcebreakerFrontEnd code
- Necessary configuration files
- Documentation
- No duplicate directories
- No large binary files
- No temporary scripts

This should fix Vercel deployment issues caused by:
- Large file sizes
- Confusing directory structure
- Unnecessary files in the build


