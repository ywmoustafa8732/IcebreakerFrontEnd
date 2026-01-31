# Troubleshooting redirect_uri_mismatch - Still Not Working

## 🔍 Step 1: Check What Redirect URI Is Actually Being Sent

### Option A: Check Vercel Logs

When you try to connect Gmail, check your **Vercel logs**. Look for:

```
⚠️  ADD THIS EXACT URI TO GOOGLE CLOUD CONSOLE:
   https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**Copy that exact URI.**

### Option B: Use Debug Endpoint

After deploying, visit:
```
https://www.icebreakerconnect.com/api/auth/gmail/debug
```

This will show you the exact redirect URI being calculated.

## 🔍 Step 2: Verify in Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to: **APIs & Services** → **Credentials**
3. Click on OAuth Client ID: `401622148367-h6agi48l2du3ihrs1oj9u7jja45uemed`
4. Look at **"Authorized redirect URIs"**

**The URI from Step 1 MUST be in this list EXACTLY** (character-for-character match).

## 🚨 Common Issues

### Issue 1: Vercel Environment Variable Override

If `GMAIL_REDIRECT_URI` is set in Vercel to:
```
https://icebreakerconnect.com/api/auth/gmail/callback
```

But you're accessing via `www.icebreakerconnect.com`, the code will use the env var instead of the dynamic origin, causing a mismatch.

**Fix:** Either:
- Remove `GMAIL_REDIRECT_URI` from Vercel (let it use dynamic origin), OR
- Set it to match how you're accessing: `https://www.icebreakerconnect.com/api/auth/gmail/callback`

### Issue 2: Trailing Slash

**❌ Wrong:**
```
https://www.icebreakerconnect.com/api/auth/gmail/callback/
```

**✅ Correct:**
```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

### Issue 3: Protocol Mismatch

**❌ Wrong:**
```
http://www.icebreakerconnect.com/api/auth/gmail/callback
```

**✅ Correct:**
```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

### Issue 4: Wrong OAuth Client ID

Make sure you're editing the OAuth Client ID that matches:
```
401622148367-h6agi48l2du3ihrs1oj9u7jja45uemed
```

If you have multiple OAuth clients, you might be editing the wrong one.

### Issue 5: Changes Not Propagated

After saving in Google Cloud Console:
- **Wait 2-5 minutes** (sometimes takes longer)
- Clear browser cache
- Try in incognito mode

## ✅ Verification Checklist

- [ ] Checked Vercel logs for exact redirect URI being sent
- [ ] Verified that exact URI is in Google Cloud Console (character-for-character match)
- [ ] Checked for trailing slashes (should be none)
- [ ] Verified protocol is `https://` (not `http://`)
- [ ] Confirmed you're editing the correct OAuth Client ID
- [ ] Removed any incorrect URIs from Google Cloud Console
- [ ] Waited 2-5 minutes after saving
- [ ] Cleared browser cache or used incognito mode
- [ ] Tried connecting Gmail again

## 🎯 Next Steps

1. **Check the debug endpoint:** Visit `https://www.icebreakerconnect.com/api/auth/gmail/debug` to see the exact redirect URI
2. **Compare with Google Cloud Console:** Make sure they match exactly
3. **Check Vercel environment variables:** Make sure `GMAIL_REDIRECT_URI` isn't set to a mismatched value
4. **Share the exact redirect URI from logs** if it still doesn't work


