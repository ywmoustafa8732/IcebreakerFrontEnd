# Google Scholar Integration 🎓

## Overview

The application now integrates with Google Scholar to fetch real research information about professors, scientists, and researchers. This allows emails to reference specific publications and research areas, demonstrating genuine research and interest.

## How It Works

### 1. **Automatic Detection**
When the system identifies an academic recipient (professor, researcher, scientist, PhD), it automatically:
- Searches Google Scholar for their profile
- Fetches their recent publications
- Retrieves citation counts and research interests

### 2. **Smart Email Generation**
Claude then incorporates specific research details into the email:
- Mentions relevant publications by title
- References specific research areas
- Shows understanding of their academic work
- Maintains professional tone and email structure

### 3. **Seamless Integration**
This happens automatically - no extra user action required. The system:
- Only activates for academic recipients
- Falls back gracefully if no profile is found
- Maintains all existing email templates and structures

## Configuration

### Environment Variable
```env
GOOGLE_SCHOLAR_API_KEY=ad6118685c90fc0ca465b91f0cbfaec02746a94209a1f98b6006c7395071a9be
```

### Recipient Detection
The system identifies academic recipients by:
- Title contains: "Professor", "Researcher", "Scientist", "PhD", "Dr."
- Recipient type detected as: `professor` or `researcher`

## Example Output

### Without Google Scholar:
```
Dear Dr. Smith,

I'm reaching out because I'm interested in machine learning research...
```

### With Google Scholar:
```
Dear Dr. Smith,

I recently read your 2024 paper "Deep Learning for Medical Imaging" 
(2,341 citations) and was fascinated by your approach to neural 
architecture search. I'm reaching out because...
```

## Technical Details

### API Used
- **SerpAPI Google Scholar Search** (using existing `SERPAPI_KEY`)
- Fetches up to 5 most recent/cited publications
- Retrieves affiliation and research interests

### Files Modified
1. **`src/lib/google-scholar-client.ts`** (NEW)
   - Scholar profile search
   - Publication fetching
   - Data formatting for email context

2. **`src/app/api/analyze-resume/route.ts`**
   - Added Google Scholar lookup step
   - Passes research info to Claude
   - Only activates for academic recipients

3. **`.env.local`**
   - Added `GOOGLE_SCHOLAR_API_KEY`

## Features

✅ **Automatic for Academics**: Only runs for professors/researchers  
✅ **Graceful Fallback**: Works fine if no data found  
✅ **Recent Publications**: Shows latest 3-5 papers  
✅ **Citation Metrics**: Includes citation counts  
✅ **Research Interests**: Lists their primary areas  
✅ **Natural Integration**: Claude weaves it into emails naturally  

## Benefits

1. **Higher Response Rate**: Personalized emails get more replies
2. **Shows Research**: Demonstrates you've done homework
3. **Builds Credibility**: Shows genuine interest in their work
4. **Automatic**: Zero extra effort for users
5. **Smart**: Only activates when relevant

## Testing

To test with an academic recipient:
1. Upload your resume
2. Enter target: "Computer Science Professors at Stanford"
3. System will find a professor, fetch their publications, and reference them in the email

## Logs

Watch for these console logs:
```
[analyze-resume] Academic recipient detected, fetching Google Scholar profile...
[Scholar] Searching for: John Smith Stanford University
[Scholar] Found profile: John Smith at Stanford University
[Scholar] Found 5 publications
[analyze-resume] ✅ Found 5 publications for John Smith
```

## Privacy & Ethics

- Only fetches publicly available academic information
- Uses data to enhance personalization, not manipulation
- Maintains professional communication standards
- Respects academic collaboration norms

