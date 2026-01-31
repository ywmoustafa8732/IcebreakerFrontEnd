#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');

const repoPath = __dirname;

console.log('📦 Preparing to push to GitHub for Vercel deployment...\n');

try {
  // Change to repo directory
  process.chdir(repoPath);
  
  console.log('📝 Adding all changes...');
  execSync('git add -A', { stdio: 'inherit' });
  
  console.log('\n💾 Committing changes...');
  const commitMessage = `feat: Add decline button, improve duplicate detection, fix Gmail connection, ensure 10 professors always generated

- Add Decline button next to Generate Email for each professor
- Improve duplicate detection to handle name variations (e.g., 'Frank J. Doyle' vs 'Frank J. Doyle III')
- Fix Gmail connection status check to handle expired tokens
- Ensure professor generation always finds 10 professors (fills with broader searches if needed)
- Update both frontend and backend duplicate checking logic
- Add vercel.json for deployment configuration
- Update .gitignore to exclude nested directories and unnecessary files
- Optimize Next.js config for Vercel deployment`;
  
  execSync(`git commit -m "${commitMessage.replace(/"/g, '\\"')}"`, { stdio: 'inherit' });
  
  console.log('\n🚀 Pushing to GitHub...');
  execSync('git push origin main', { stdio: 'inherit' });
  
  console.log('\n✅ Successfully pushed to GitHub!');
  console.log('🔄 Vercel should automatically detect the changes and start deploying...');
  console.log('📊 Check your Vercel dashboard for deployment status.');
  
} catch (error) {
  console.error('\n❌ Error:', error.message);
  if (error.stdout) console.log('Output:', error.stdout.toString());
  if (error.stderr) console.error('Error:', error.stderr.toString());
  process.exit(1);
}


