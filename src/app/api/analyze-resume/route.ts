import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { detectRecipientType, generateTemplateGuidance } from "@/lib/email-templates";
import { searchProfessional, searchForEmail, searchBankingProfessionals } from "@/lib/serpapi-client";
import { searchProfessionalWithGoogle, searchForEmailWithGoogle } from "@/lib/google-custom-search-client";
import { findEmailWithHunter, verifyEmailWithHunter } from "@/lib/hunter-client";
import { searchGoogleScholar, formatScholarInfoForEmail } from "@/lib/google-scholar-client";

type AnalyzeResumeBody = {
  resumeText: string;
};

type ResumeInfo = {
  emailTemplate?: string;
  subject?: string;
  body?: string;
  name?: string;
  email?: string;
  professorName?: string;
  professorTitle?: string;
  professorResearch?: string;
  professorEmail?: string;
  professorUrl?: string;
  recipientType?: string;
  wordCount?: number;
};

/**
 * Search for professionals using SerpAPI with deep search capabilities
 * Searches LinkedIn, company sites, university sites, etc.
 */
async function searchForProfessional(
  researchInterests: string,
  userId: string,
  anthropic: Anthropic,
  targetGroup?: string,
  emailPurpose?: string
): Promise<{ name: string; title: string; research: string; url: string; email?: string }> {
  const serpApiKey = process.env.SERPAPI_KEY || process.env.SERP_API_KEY;
  
  if (!serpApiKey) {
    console.error("[analyze-resume] SerpAPI not configured");
    throw new Error("SerpAPI not configured. Please set SERPAPI_KEY in environment variables.");
  }

  try {
    // Get previously contacted people to avoid duplicates
    const { adminDb } = await import("@/lib/firebase-admin");
    const usedContactsSnapshot = await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .select("professorName")
      .get();
    
    const usedNames = new Set(
      usedContactsSnapshot.docs
        .map(doc => doc.data().professorName)
        .filter(Boolean)
    );
    
    console.log("[analyze-resume] Previously contacted:", Array.from(usedNames));
    
    // Use SerpAPI for deep search
    console.log("[analyze-resume] Using SerpAPI for deep search");
    console.log("[analyze-resume] Target group:", targetGroup);
    console.log("[analyze-resume] Research interests:", researchInterests);
    
    // Extract institution from target group or email purpose
    const institutionFromTarget = extractInstitution(targetGroup || '');
    const institutionFromPurpose = extractInstitution(emailPurpose || '');
    const requiredInstitution = institutionFromTarget || institutionFromPurpose;
    
    if (requiredInstitution) {
      console.log("[analyze-resume] Required institution:", requiredInstitution);
    }
    
    // Build complete search query including institution
    let completeTargetGroup = targetGroup;
    if (requiredInstitution && targetGroup && !targetGroup.toLowerCase().includes(requiredInstitution.toLowerCase())) {
      completeTargetGroup = `${targetGroup} at ${requiredInstitution}`;
      console.log("[analyze-resume] Enhanced target group:", completeTargetGroup);
    }
    
    let searchResults;
    
    // Use Google Custom Search API as primary search method
    console.log("[analyze-resume] Using Google Custom Search API for professional search");
    console.log("[analyze-resume] Target group:", completeTargetGroup);
    console.log("[analyze-resume] Research interests:", researchInterests);
    
    try {
      // Use Google Custom Search API
      searchResults = await searchProfessionalWithGoogle({
        targetGroup: completeTargetGroup,
        researchInterests: researchInterests
      });
      console.log("[analyze-resume] Google Custom Search found", searchResults.length, "results");
    } catch (error) {
      console.error("[analyze-resume] Google Custom Search failed:", error);
      throw error;
    }
    
    if (searchResults.length === 0) {
      throw new Error("No search results found. Try being more specific with your target group.");
    }
    
    // Format results for Claude (handle both SerpAPI and Google Custom Search formats)
    const searchResultsText = searchResults.slice(0, 15).map((item, idx) => `
Result ${idx + 1}:
Title: ${item.title}
Link: ${item.link}
Snippet: ${item.snippet}
Display Link: ${item.displayed_link || ''}
`).join("\n");
    
    console.log("[analyze-resume] Using Claude to extract professional info from Google Custom Search results");
    
    const parsePrompt = `You are analyzing deep search results (from LinkedIn, company sites, university sites, etc.) to find ONE REAL professional.

Target: ${completeTargetGroup || 'professionals with expertise in ' + researchInterests}
${requiredInstitution ? `REQUIRED INSTITUTION: ${requiredInstitution} - MUST find someone who works at this specific institution!` : ''}
Research interests/field: ${researchInterests}

CRITICAL INSTRUCTIONS:
1. Find a REAL person's name from the search results
2. Look for LinkedIn profiles, company pages, university faculty pages, professional directories
3. AVOID these people (already contacted): ${Array.from(usedNames).join(", ")}
4. Extract their ACTUAL name, title/position, company/organization, and specialization
5. Look for email addresses in the snippets (format: name@company.com or name@university.edu)
6. Return ONLY valid JSON - no additional text
7. Choose someone who matches the target criteria and would be a good contact

Required JSON format:
{
  "name": "Full Name (e.g., Dr. Jane Smith, John Doe)",
  "title": "Position, Company/University (e.g., Vice President, Goldman Sachs)",
  "research": "Brief description of their expertise/focus area",
  "url": "Profile/page URL (LinkedIn, company site, faculty page, etc.)",
  "email": "email@domain.com (if found in snippets, otherwise empty string)"
}

Search Results:
${searchResultsText}`;

    const parseCompletion = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 600,
      temperature: 0.5,
      messages: [{ role: "user", content: parsePrompt }]
    });

    const parseText = parseCompletion.content?.find((block) => block.type === "text");
    const parseTextContent = parseText && parseText.type === "text" ? parseText.text : "";
    
    console.log("[analyze-resume] Claude parse response:", parseTextContent);
    
    const parseJson = parseTextContent.match(/\{[\s\S]*\}/)?.[0];
    if (!parseJson) {
      throw new Error("Could not extract JSON from Claude response");
    }
    
    const professionalData = JSON.parse(parseJson) as { 
      name: string; 
      title: string; 
      research: string; 
      url: string;
      email?: string;
    };
    
    // Validate the data
    if (!professionalData.name || !professionalData.title) {
      throw new Error("Missing required professional information");
    }
    
    // Check if already contacted
    if (usedNames.has(professionalData.name)) {
      console.warn("[analyze-resume] Person already contacted");
      throw new Error("Professional already contacted");
    }
    
    console.log("[analyze-resume] ✅ Found professional:", professionalData.name);
    if (professionalData.email) {
      console.log("[analyze-resume] ✉️ Email found:", professionalData.email);
    }
    
    // Validate institution match if required
    if (requiredInstitution) {
      const matches = matchesInstitution(professionalData, requiredInstitution);
      if (!matches) {
        console.log(`[analyze-resume] ❌ ${professionalData.name} does not work at ${requiredInstitution}, skipping...`);
        throw new Error(`Professional not at required institution: ${requiredInstitution}`);
      }
      console.log(`[analyze-resume] ✅ Confirmed ${professionalData.name} works at ${requiredInstitution}`);
    }
    
    return professionalData;
  } catch (error) {
    console.error("[analyze-resume] Search error:", error);
    throw error;
  }
}

/**
 * Deep email search using SerpAPI
 */
async function searchForProfessionalEmail(
  name: string,
  title: string,
  anthropic: Anthropic
): Promise<string | undefined> {
  const serpApiKey = process.env.SERPAPI_KEY || process.env.SERP_API_KEY;
  
  if (!serpApiKey) {
    return undefined;
  }

  try {
    // Extract organization from title
    const orgMatch = title.match(/,\s*(.+?)(?:,|$)/);
    const organization = orgMatch ? orgMatch[1].trim() : "";
    
    console.log("[analyze-resume] Deep email search for:", name, "at", organization);
    
    // Use Google Custom Search API for email search
    let emailResults;
    try {
      emailResults = await searchForEmailWithGoogle({
        name: name,
        company: organization.includes('University') || organization.includes('College') ? undefined : organization,
        university: organization.includes('University') || organization.includes('College') ? organization : undefined,
      });
      console.log("[analyze-resume] Google Custom Search email search returned", emailResults.length, "results");
    } catch (error) {
      console.error("[analyze-resume] Google Custom Search email search failed:", error);
      throw error;
    }
    
    if (emailResults.length === 0) {
      return undefined;
    }
    
    // Format results for Claude
    const emailResultsText = emailResults.slice(0, 10).map((item, idx) => `
Result ${idx + 1}:
Title: ${item.title}
Link: ${item.link}
Snippet: ${item.snippet}
`).join("\n");
    
    const emailPrompt = `Extract the email address for ${name} at ${organization} from these search results.

CRITICAL INSTRUCTIONS:
1. Look for email addresses in format: name@domain.com or name@university.edu
2. The email MUST belong to ${name} specifically
3. Verify it's from ${organization}'s domain
4. Common patterns: firstnamelastname@, flastname@, firstname.lastname@
5. If you find a valid email, return ONLY the email address as plain text (no quotes, no extra text)
6. If no email is found, return exactly: "NOT_FOUND"

Search Results:
${emailResultsText}`;

    const emailCompletion = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 200,
      temperature: 0,
      messages: [{ role: "user", content: emailPrompt }]
    });

    const emailText = emailCompletion.content?.find((block) => block.type === "text");
    const emailContent = emailText && emailText.type === "text" ? emailText.text.trim() : "";
    
    console.log("[analyze-resume] Email extraction result:", emailContent);
    
    if (emailContent && emailContent !== "NOT_FOUND" && emailContent.includes("@")) {
      const emailMatch = emailContent.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
      if (emailMatch) {
        const email = emailMatch[1];
        console.log("[analyze-resume] ✅ Found email:", email);
        return email;
      }
    }
    
    console.log("[analyze-resume] ❌ No email found");
    return undefined;
  } catch (error) {
    console.error("[analyze-resume] Email search error:", error);
    return undefined;
  }
}

/**
 * Extract company name from target group string
 */
function extractCompanyName(targetGroup: string): string {
  const match = targetGroup.match(/at\s+([A-Z][a-zA-Z\s&]+?)(?:\s|,|$)/);
  return match ? match[1].trim() : '';
}

/**
 * Extract institution/organization from target group or email purpose
 * Handles universities, companies, organizations
 */
function extractInstitution(text: string): string | null {
  if (!text) return null;
  
  // Match "at [Institution]" pattern
  const atMatch = text.match(/\bat\s+([A-Z][a-zA-Z\s&.-]+(?:University|College|Institute|School|Lab|Laboratory|Medical Center|Hospital|[A-Z]{2,}))/i);
  if (atMatch) {
    return atMatch[1].trim();
  }
  
  // Match common university patterns
  const universityMatch = text.match(/([A-Z][a-zA-Z\s&.-]+?)\s+(?:University|College|Institute)/i);
  if (universityMatch) {
    return universityMatch[0].trim();
  }
  
  // Match common company patterns
  const companyMatch = text.match(/([A-Z][a-zA-Z\s&.-]+?)\s+(?:Inc|Corp|Corporation|Company|LLC|Ltd)/i);
  if (companyMatch) {
    return companyMatch[0].trim();
  }
  
  return null;
}

/**
 * Check if professional's affiliation matches the required institution
 */
function matchesInstitution(professionalInfo: { title: string; url?: string }, requiredInstitution: string): boolean {
  if (!requiredInstitution) return true;
  
  const normalizedRequired = requiredInstitution.toLowerCase().replace(/[^a-z0-9]/g, '');
  const titleLower = professionalInfo.title.toLowerCase();
  const urlLower = (professionalInfo.url || '').toLowerCase();
  
  // Check if institution appears in title or URL
  const inTitle = titleLower.includes(requiredInstitution.toLowerCase()) ||
                  titleLower.replace(/[^a-z0-9]/g, '').includes(normalizedRequired);
  const inUrl = urlLower.includes(requiredInstitution.toLowerCase()) ||
                urlLower.replace(/[^a-z0-9]/g, '').includes(normalizedRequired);
  
  return inTitle || inUrl;
}

type AnalyzeResumeRequestBody = AnalyzeResumeBody & {
  userId?: string;
  targetGroup?: string;
  emailPurpose?: string;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnalyzeResumeRequestBody;

    if (!body?.resumeText) {
      return NextResponse.json({ 
        error: "Missing resume text", 
        details: "Please provide resumeText in the request body" 
      }, { status: 400 });
    }

    if (!body.resumeText.trim()) {
      return NextResponse.json({ 
        error: "Empty resume text", 
        details: "The resume text cannot be empty" 
      }, { status: 400 });
    }

    const apiKey = process.env.CLAUDE_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ 
        error: "API configuration error", 
        details: "Claude API key is not configured" 
      }, { status: 500 });
    }

    const anthropic = new Anthropic({ apiKey });
    
    console.log("[analyze-resume] Step 1: Extracting user info and research interests");

    // Extract user info and research interests
    const extractPrompt = `Analyze this resume and extract:
1. The person's full name
2. Their email address
3. Their main skills, interests, and career goals (summarize in 2-3 keywords)

Return ONLY valid JSON with these fields:
- name
- email  
- researchInterests (or careerInterests)

Resume text:
${body.resumeText}`;

    // Retry logic for Claude API overload
    let extractCompletion: Awaited<ReturnType<typeof anthropic.messages.create>> | undefined;
    let retries = 0;
    const maxRetries = 3;
    
    while (retries < maxRetries) {
      try {
        extractCompletion = await anthropic.messages.create({
          model: "claude-sonnet-4-20250514",
          max_tokens: 500,
          temperature: 0.3,
          messages: [{ role: "user", content: extractPrompt }]
        });
        break; // Success, exit loop
      } catch (error: any) {
        if (error.status === 529 && retries < maxRetries - 1) {
          retries++;
          console.log(`[analyze-resume] Claude overloaded, retry ${retries}/${maxRetries} in 2s...`);
          await new Promise(resolve => setTimeout(resolve, 2000));
        } else {
          throw error; // Give up or different error
        }
      }
    }

    if (!extractCompletion) {
      throw new Error("Failed to extract user info after retries");
    }

    // Handle both Message and Stream types
    const extractText = 'content' in extractCompletion 
      ? extractCompletion.content?.find((block: any) => block.type === "text")
      : null;
    const extractTextContent = extractText && extractText.type === "text" ? extractText.text : "";
    
    const extractJson = extractTextContent.match(/\{[\s\S]*\}/)?.[0];
    if (!extractJson) {
      throw new Error("Failed to extract user info");
    }
    
    const userInfo = JSON.parse(extractJson) as { name: string; email: string; researchInterests: string };
    console.log("[analyze-resume] User info:", userInfo);

    // Step 2: Search for professionals using SerpAPI and keep trying until we find one with a verified email
    console.log("[analyze-resume] Step 2: Searching for professionals using SerpAPI");
    
    if (!body.userId) {
      return NextResponse.json({ 
        error: "Missing userId", 
        details: "userId is required to avoid duplicate recommendations" 
      }, { status: 400 });
    }
    
    // Try up to 5 different professionals until we find one with a verified email
    let professionalInfo: { name: string; title: string; research: string; url: string; email?: string } | null = null;
    let attemptCount = 0;
    const maxAttempts = 5;
    
    while (attemptCount < maxAttempts) {
      attemptCount++;
      console.log(`[analyze-resume] Attempt ${attemptCount}/${maxAttempts}: Finding professional...`);
      
      try {
        professionalInfo = await searchForProfessional(
          userInfo.researchInterests,
          body.userId,
          anthropic,
          body.targetGroup,
          body.emailPurpose
        );
      } catch (error) {
        // If error is due to institution mismatch, already contacted, or JSON parsing issues, continue to next
        if (error instanceof Error && (
            error.message.includes('required institution') || 
            error.message.includes('already contacted') ||
            error.message.includes('Could not extract JSON') ||
            error.message.includes('Missing required professional information')
        )) {
          console.log(`[analyze-resume] ${error.message}, trying next professional...`);
          continue;
        }
        // For other errors, propagate
        throw error;
      }
      
      // If we couldn't find any professional, stop
      if (!professionalInfo) {
        console.log("[analyze-resume] No more professionals found");
        break;
      }
      
      console.log(`[analyze-resume] Found: ${professionalInfo.name} (${professionalInfo.title})`);
      
      // Try to find and verify email for this professional
      let verifiedEmail: string | null = null;

      // Step 2.5: Try Hunter.io first for email finding
      if (!professionalInfo.email) {
        console.log(`[analyze-resume] Step 2.5 (Attempt ${attemptCount}): Trying Hunter.io...`);
        const hunterEmail = await findEmailWithHunter({
          name: professionalInfo.name,
          title: professionalInfo.title,
          url: professionalInfo.url
        });
        
        if (hunterEmail) {
          // Verify the email found by Hunter.io
          const verification = await verifyEmailWithHunter(hunterEmail);
          if (verification.isValid) {
            verifiedEmail = hunterEmail;
            professionalInfo.email = hunterEmail;
            console.log(`[analyze-resume] ✅ Hunter.io found and verified email: ${hunterEmail}`);
          } else {
            console.log(`[analyze-resume] ⚠️ Hunter.io found email but verification failed: ${verification.status}`);
          }
        }
      }

      // Step 2.6: Fallback to SerpAPI deep search if Hunter.io didn't find email
      if (!verifiedEmail) {
        console.log(`[analyze-resume] Step 2.6 (Attempt ${attemptCount}): Trying SerpAPI deep web search...`);
        const foundEmail = await searchForProfessionalEmail(
          professionalInfo.name,
          professionalInfo.title,
          anthropic
        );
        if (foundEmail) {
          // Verify email found by SerpAPI
          console.log(`[analyze-resume] SerpAPI found potential email, verifying with Hunter.io...`);
          const verification = await verifyEmailWithHunter(foundEmail);
          if (verification.isValid) {
            verifiedEmail = foundEmail;
            professionalInfo.email = foundEmail;
            console.log(`[analyze-resume] ✅ SerpAPI email verified: ${foundEmail}`);
          } else {
            console.log(`[analyze-resume] ⚠️ SerpAPI email verification failed: ${verification.status}`);
          }
        }
      }
      
      // If we found a verified email, break out of the retry loop
      if (verifiedEmail) {
        console.log(`[analyze-resume] ✅ SUCCESS! Found verified email for ${professionalInfo.name} on attempt ${attemptCount}`);
        break;
      }
      
      // No verified email for this professional, mark them as contacted to avoid in next attempt
      console.log(`[analyze-resume] ❌ No verified email for ${professionalInfo.name}, trying next professional...`);
      
      // Add to contacted list to avoid duplicates
      const { adminDb } = await import("@/lib/firebase-admin");
      await adminDb
        .collection("users")
        .doc(body.userId)
        .collection("runs")
        .add({
          professorName: professionalInfo.name,
          status: "skipped_no_email",
          timestamp: new Date().toISOString()
        });
    }
    
    // Step 2.7: Check if we found a professional with verified email
    if (!professionalInfo || !professionalInfo.email) {
      console.log(`[analyze-resume] ❌ No verified email found after ${attemptCount} attempts`);
      return NextResponse.json({ 
        error: "No verified email found", 
        details: `Searched ${attemptCount} professionals but could not find any with a verified email address. Please try a different target group or be more specific.`
      }, { status: 404 });
    }

    // Step 3: Fetch Google Scholar data for academic recipients
    let scholarInfo = '';
    const recipientType = detectRecipientType({
      title: professionalInfo.title,
      research: professionalInfo.research,
      name: professionalInfo.name,
      url: professionalInfo.url
    });
    
    // Check if recipient is academic (professor, researcher, scientist)
    const isAcademic = recipientType === 'academic_outreach' || 
                      professionalInfo.title.toLowerCase().includes('professor') ||
                      professionalInfo.title.toLowerCase().includes('researcher') ||
                      professionalInfo.title.toLowerCase().includes('scientist') ||
                      professionalInfo.title.toLowerCase().includes('phd') ||
                      professionalInfo.title.toLowerCase().includes('dr.');
    
    if (isAcademic) {
      console.log("[analyze-resume] Academic recipient detected, fetching Google Scholar profile...");
      
      // Extract affiliation/university from title
      const affiliationMatch = professionalInfo.title.match(/(?:at|,)\s+([A-Z][a-zA-Z\s&]+(?:University|Institute|College|Lab))/);
      const affiliation = affiliationMatch ? affiliationMatch[1].trim() : undefined;
      
      const scholarProfile = await searchGoogleScholar({
        name: professionalInfo.name,
        affiliation: affiliation
      });
      
      if (scholarProfile && scholarProfile.recentPublications.length > 0) {
        scholarInfo = formatScholarInfoForEmail(scholarProfile);
        console.log(`[analyze-resume] ✅ Found ${scholarProfile.recentPublications.length} publications for ${professionalInfo.name}`);
      } else {
        console.log(`[analyze-resume] No Google Scholar data found for ${professionalInfo.name}`);
      }
    }
    
    // Step 4: Generate personalized email based on USER INPUT
    console.log("[analyze-resume] Step 4: Generating personalized email");
    
    const templateGuidance = generateTemplateGuidance(recipientType);
    
    console.log("[analyze-resume] Detected recipient type:", recipientType);
    console.log("[analyze-resume] Target group:", body.targetGroup || "Not specified");
    console.log("[analyze-resume] Email purpose:", body.emailPurpose || "Not specified");
    
    // Build the email generation prompt with user input priority
    const hasUserInput = body.targetGroup || body.emailPurpose;
    
    const emailPrompt = `You are writing a professional outreach email.

RECIPIENT: ${professionalInfo.name} (${professionalInfo.title})
Their expertise: ${professionalInfo.research}

${scholarInfo ? `
**RECIPIENT'S RESEARCH PROFILE (Google Scholar):**
${scholarInfo}

CRITICAL: You MUST reference at least ONE specific publication or research area from above. This is non-negotiable - it shows you've actually researched their work.
` : `
**RESEARCH CONTEXT:**
Based on their profile: ${professionalInfo.research}

CRITICAL: You MUST mention specific aspects of their research area. For example:
- If they work on "ML systems", mention specific ML techniques or applications
- If they work on "databases", mention distributed systems, query optimization, etc.
- If they work on "computer vision", mention specific CV challenges or applications
Be SPECIFIC about what aspect of their research interests you, not just generic statements.
`}

${hasUserInput ? `
**USER'S SPECIFIC INSTRUCTIONS (HIGHEST PRIORITY):**
${body.targetGroup ? `Target audience: ${body.targetGroup}` : ''}
${body.emailPurpose ? `Email purpose: ${body.emailPurpose}` : ''}

IMPORTANT: Follow the user's instructions closely. The template below is only a guideline if the user hasn't specified much.
` : ''}

${templateGuidance}

Based on this resume, create a HIGHLY PERSONALIZED email that:

1. **Length:** 110-150 words total (2 tight paragraphs, 5-6 sentences)
2. **Subject line:** Compelling and specific to their ACTUAL research work
3. **Structure:**
   - Paragraph 1: Introduction + SPECIFIC connection to their work on "${professionalInfo.research}"
     * MUST mention a specific research area, technique, or application from their work
     * MUST show you understand what they actually do
   ${body.emailPurpose ? `- Focus on: ${body.emailPurpose}` : '- Paragraph 2: Your relevant experience + clear ask'}
4. **Tone:** Warm, professional, human — NOT corporate, NOT robotic
5. **Specificity:** Reference SPECIFIC aspects of their research, not just generic interest
6. **Call to action:** ${body.emailPurpose || 'Low-pressure invitation for brief conversation'}

The email MUST:
- ${body.emailPurpose ? `Achieve this goal: ${body.emailPurpose}` : 'Show genuine interest with specific connections'}
- Be concise (professionals need to actually READ it)
- Make authentic connections between their SPECIFIC research and your background
- Be written in first person with natural language
- Reference ${professionalInfo.name}'s SPECIFIC research work (techniques, applications, or focus areas)
- Demonstrate you've actually read about their work, not just their title
- Be ready to send (complete and polished)

EXAMPLES OF GOOD VS BAD:
❌ BAD: "I'm interested in your machine learning research"
✅ GOOD: "I'm fascinated by your work on scalable ML systems for real-time prediction"

❌ BAD: "I'd like to learn about your work in finance"
✅ GOOD: "Your research on algorithmic trading systems and market microstructure caught my attention"

Return ONLY valid JSON with these fields:
- subject (ONLY the subject line text, without "Subject:" prefix)
- body (ONLY the email body with greeting, paragraphs, closing, signature - NO subject line)
- name (student's full name from resume)
- email (student's email from resume)
- professorName ("${professionalInfo.name}")
- professorTitle ("${professionalInfo.title}")
- professorResearch ("${professionalInfo.research}")
- professorEmail ("${professionalInfo.email || ""}")
- professorUrl ("${professionalInfo.url}")

Resume text:
${body.resumeText}`;

    const emailCompletion = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4000,
      temperature: 0.7,
      messages: [{ role: "user", content: emailPrompt }]
    });

    const emailText = emailCompletion.content?.find((block) => block.type === "text");
    const emailTextContent = emailText && emailText.type === "text" ? emailText.text : "";

    if (!emailTextContent) {
      throw new Error("Claude response was empty");
    }

    const jsonMatch = emailTextContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("Could not extract JSON from Claude response:", emailTextContent);
      throw new Error("Failed to parse Claude response");
    }

    const parsed = JSON.parse(jsonMatch[0]) as ResumeInfo;
    
    // Ensure professional email and URL are included
    if (!parsed.professorEmail && professionalInfo.email) {
      parsed.professorEmail = professionalInfo.email;
    }
    if (!parsed.professorUrl) {
      parsed.professorUrl = professionalInfo.url;
    }
    
    // Add recipient type for frontend display
    parsed.recipientType = recipientType;
    
    // Create emailTemplate and calculate word count
    if (parsed.subject && parsed.body) {
      parsed.emailTemplate = `Subject: ${parsed.subject}\n\n${parsed.body}`;
      const bodyWords = parsed.body.split(/\s+/).filter(w => w.length > 0);
      parsed.wordCount = bodyWords.length;
    }
    
    console.log("[analyze-resume] ✅ Generated personalized email");
    console.log("[analyze-resume] Recipient:", parsed.professorName);
    console.log("[analyze-resume] Recipient type:", recipientType);
    console.log("[analyze-resume] Email word count:", parsed.wordCount);
    console.log("[analyze-resume] Email found:", parsed.professorEmail ? "Yes" : "No");
    console.log("[analyze-resume] Subject:", parsed.subject);

    return NextResponse.json({ success: true, info: parsed });
  } catch (error) {
    console.error("[analyze-resume] Failed to analyze resume:", error);
    
    let errorMessage = "Failed to analyze resume";
    let errorDetails = "An unexpected error occurred while analyzing your resume.";
    
    if (error instanceof Error) {
      errorDetails = error.message;
      
      if (error.message.includes("API key")) {
        errorMessage = "API configuration error";
        errorDetails = "The Claude API key is invalid or not properly configured.";
      } else if (error.message.includes("SerpAPI")) {
        errorMessage = "Search API error";
        errorDetails = error.message;
      } else if (error.message.includes("No search results")) {
        errorMessage = "No results found";
        errorDetails = error.message;
      }
    }
    
    return NextResponse.json({ 
      error: errorMessage, 
      details: errorDetails
    }, { status: 500 });
  }
}
