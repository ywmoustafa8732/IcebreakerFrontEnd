# Hunter.io Email Finding Flow - Test Case

## Current Implementation (Correct Flow)

### Step 1: Extract Company Domain from Title
**Input:** 
- Name: "Paul Rothfeld"
- Title: "Investment Banking Vice President, Goldman Sachs"
- URL: "https://www.linkedin.com/in/paul-rothfeld"

**Domain Extraction Priority:**
1. ✅ **Check title for company name** → "Goldman Sachs" found → `gs.com`
2. ❌ Skip explicit domain (none in title)
3. ❌ Skip university domain (not a university)
4. ❌ Skip URL domain (linkedin.com is in skip list)

**Result:** Domain = `gs.com` ✅

### Step 2: Hunter.io Email Finder API Call
**Request:**
```
GET https://api.hunter.io/v2/email-finder
  ?domain=gs.com
  &first_name=Paul
  &last_name=Rothfeld
  &api_key=YOUR_KEY
```

**Expected Response (if found):**
```json
{
  "data": {
    "email": "paul.rothfeld@gs.com",
    "score": 92,
    "status": "valid"
  }
}
```

### Step 3: Hunter.io Email Verifier API Call
**If email found in Step 2, verify it:**

**Request:**
```
GET https://api.hunter.io/v2/email-verifier
  ?email=paul.rothfeld@gs.com
  &api_key=YOUR_KEY
```

**Expected Response:**
```json
{
  "data": {
    "status": "valid",
    "score": 95,
    "mx_records": true,
    "smtp_check": true
  }
}
```

### Step 4: Decision
- ✅ **If score >= 70 AND status = "valid"** → Use email
- ❌ **If score < 70 OR status != "valid"** → Try next recipient

## What Was Wrong Before

### Old Behavior:
```
Title: "Investment Banking Vice President, Goldman Sachs"
URL: "https://www.linkedin.com/in/paul-rothfeld"
↓
Domain extracted: linkedin.com ❌ (Wrong! Used URL instead of company)
↓
Hunter.io lookup: paul.rothfeld@linkedin.com ❌ (Nonsense email)
↓
Result: No email found ❌
```

### New Behavior:
```
Title: "Investment Banking Vice President, Goldman Sachs"
URL: "https://www.linkedin.com/in/paul-rothfeld"
↓
Domain extracted: gs.com ✅ (Correct! Matched "Goldman Sachs" in title)
↓
Hunter.io lookup: paul.rothfeld@gs.com ✅ (Real corporate email)
↓
Hunter.io verify: score 95, status "valid" ✅
↓
Result: Email found and verified! ✅
```

## Summary

**Two-Step Process:**
1. **Hunter.io Email Finder** - Takes name + domain → **Finds** the email
2. **Hunter.io Email Verifier** - Takes email → **Verifies** it's valid

**Key Fix:**
- Extract `gs.com` from "Goldman Sachs" in title
- NOT `linkedin.com` from the LinkedIn URL

**Result:**
- Real corporate emails found and verified
- Only returns results with verified emails (score >= 70, status = "valid")

