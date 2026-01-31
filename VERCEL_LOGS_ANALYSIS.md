# Vercel Logs Analysis - redirect_uri_mismatch Fix

## 🔍 What I See in Your Logs

Your requests are coming from: **`www.icebreakerconnect.com`**

This means the redirect URI being generated should be:
```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

## ✅ What You Need to Do

### 1. Google Cloud Console

Make sure you have **EXACTLY** this redirect URI in Google Cloud Console:

```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**Important:** Since you're accessing via `www.icebreakerconnect.com`, the redirect URI MUST include `www`.

### 2. Vercel Environment Variables

In Vercel, set:

```bash
GMAIL_REDIRECT_URI=https://www.icebreakerconnect.com/api/auth/gmail/callback
```

**OR** you can set it to the non-www version and the code will auto-detect:

```bash
GMAIL_REDIRECT_URI=https://icebreakerconnect.com/api/auth/gmail/callback
```

But since you're accessing via `www`, make sure `https://www.icebreakerconnect.com/api/auth/gmail/callback` is in Google Cloud Console.

### 3. Complete List for Google Cloud Console

You should have ALL of these:

```
http://localhost:3000/api/auth/gmail/callback
https://icebreakerconnect.com/api/auth/gmail/callback
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

## 🎯 The Issue

Since your logs show requests from `www.icebreakerconnect.com`, the code is generating:
```
https://www.icebreakerconnect.com/api/auth/gmail/callback
```

But if this exact URI is NOT in Google Cloud Console, you'll get `redirect_uri_mismatch`.

## ✅ Quick Fix

1. **Add to Google Cloud Console:**
   ```
   https://www.icebreakerconnect.com/api/auth/gmail/callback
   ```

2. **Save and wait 1-2 minutes**

3. **Try connecting Gmail again**

4. **Check Vercel logs** - You should now see more detailed logging showing the exact redirect URI being used

## 📝 After Deploying the New Code

Once the new code with enhanced logging is deployed, you'll see in Vercel logs:

```
[gmail-auth] Using redirect URI: https://www.icebreakerconnect.com/api/auth/gmail/callback
[gmail-auth] Request origin: https://www.icebreakerconnect.com
[gmail-auth] Redirect URI in auth URL: https://www.icebreakerconnect.com/api/auth/gmail/callback
[gmail-auth] URIs match: true
```

This will help you verify the exact redirect URI being sent matches what's in Google Cloud Console.


