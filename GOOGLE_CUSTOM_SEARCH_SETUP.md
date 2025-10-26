# Google Custom Search API Setup

## Overview
Your app now uses Google Custom Search API to find professors based on resume keywords. This replaces the Bright Data scraper with a more reliable and cost-effective solution.

## Setup Steps

### 1. Enable Google Custom Search API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project or create a new one
3. Navigate to **APIs & Services** → **Library**
4. Search for **"Custom Search API"**
5. Click **Enable**

### 2. Create API Key

1. Go to **APIs & Services** → **Credentials**
2. Click **+ CREATE CREDENTIALS** → **API Key**
3. Copy the API key
4. (Optional but recommended) Click **Edit** → **Restrict Key**:
   - Under **API restrictions**, select **Restrict key**
   - Choose **Custom Search API** from the dropdown
   - Click **Save**

### 3. Create Custom Search Engine

1. Go to [Programmable Search Engine](https://programmablesearchengine.google.com/controlpanel/all)
2. Click **Add** to create a new search engine
3. Configure:
   - **Name**: Academic Professor Search
   - **What to search**: Search the entire web
   - **Search settings**: 
     - Enable **Image search**: OFF
     - Enable **SafeSearch**: ON
4. Click **Create**
5. Copy your **Search engine ID** (looks like: `a12345678901234567:abc_defghij`)

### 4. Configure Environment Variables

Add these to your `.env.local`:

```bash
# Google Custom Search API
GOOGLE_CUSTOM_SEARCH_API_KEY=your_api_key_here
GOOGLE_CUSTOM_SEARCH_ENGINE_ID=your_search_engine_id_here
```

## How It Works

1. **User uploads resume** → Claude extracts research interests (e.g., "Geospatial AI, Machine Learning")
2. **Google Custom Search** → Searches for professors matching those interests
3. **Claude analyzes results** → Extracts professor name, title, university, and research focus
4. **Duplicate prevention** → Checks user's previous runs to avoid recommending the same professor twice
5. **Email generation** → Creates personalized outreach email to the new professor

## Features

### ✅ Duplicate Prevention
- Tracks all professors recommended to each user
- Automatically excludes them from future searches
- Ensures unique professors for every new run

### ✅ Keyword-Based Search
- Uses research interests from resume
- Finds professors with matching expertise
- More targeted than generic scraping

### ✅ Real Professor Data
- Gets actual faculty pages, LinkedIn profiles
- Extracts real names and universities
- Includes faculty page URLs

## Pricing

**Free Tier:**
- 100 queries per day (free)
- More than enough for typical usage

**Paid Tier:**
- $5 per 1,000 queries after free tier
- Very cost-effective compared to web scraping services

[Google Custom Search API Pricing](https://developers.google.com/custom-search/v1/overview#pricing)

## Testing

Once configured, test the integration:

1. Upload a resume at `/new`
2. Check server logs for:
   ```
   [analyze-resume] Searching Google for professors: ...
   [analyze-resume] Google Search returned X results
   [analyze-resume] Previously used professors: [...]
   [analyze-resume] ✅ Found new professor: Dr. ...
   ```
3. Create multiple runs - you should see different professors each time!

## Troubleshooting

### "Google Custom Search API not configured"
- Check that both env variables are set in `.env.local`
- Restart your dev server after adding variables

### "API key not valid"
- Verify the API key is correct
- Check that Custom Search API is enabled in Google Cloud Console
- Make sure API key restrictions allow Custom Search API

### "No search results found"
- Search engine might be too restrictive
- Try editing the search engine to "Search the entire web"
- Check that the search query makes sense (logged in console)

### "Professor already contacted"
- This is intentional! It means the system is working
- The same professor won't be recommended twice
- Try uploading a different resume or wait for more runs

## Benefits vs Bright Data

| Feature | Google Custom Search | Bright Data (Old) |
|---------|---------------------|-------------------|
| Cost | $0 - $5/1000 queries | $$$+ per month |
| Reliability | High (Google infra) | Variable |
| Setup | Simple API key | Complex zone config |
| Results Quality | Excellent | Depends on scraping |
| Duplicate Tracking | ✅ Built-in | ❌ Manual |
| Rate Limits | 100/day free | Varies by plan |

## Next Steps

Consider adding:
- Retry logic if no suitable professor found
- Ability to search specific universities
- Filter by professor's h-index or citations
- Save professor URLs for future reference

