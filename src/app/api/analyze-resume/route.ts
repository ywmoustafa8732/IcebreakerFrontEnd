import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { detectRecipientType, generateTemplateGuidance } from "@/lib/email-templates";
import { searchProfessional, searchForEmail, searchBankingProfessionals } from "@/lib/serpapi-client";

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
    
    let searchResults;
    
    // Determine search strategy based on target group
    if (targetGroup && (
      targetGroup.toLowerCase().includes('bank') ||
      targetGroup.toLowerCase().includes('finance') ||
      targetGroup.toLowerCase().includes('investment') ||
      targetGroup.toLowerCase().includes('ib ')
    )) {
      // Banking/Finance search
      console.log("[analyze-resume] Detected banking/finance target");
      searchResults = await searchBankingProfessionals({
        targetGroup: targetGroup || '',
        bank: extractCompanyName(targetGroup || ''),
      });
    } else {
      // General professional search (professors, engineers, VCs, etc.)
      searchResults = await searchProfessional({
        targetGroup: targetGroup,
        researchInterests: researchInterests
      });
    }
    
    console.log("[analyze-resume] SerpAPI found", searchResults.length, "results");
    
    if (searchResults.length === 0) {
      throw new Error("No search results found. Try being more specific with your target group.");
    }
    
    // Format results for Claude
    const searchResultsText = searchResults.slice(0, 15).map((item, idx) => `
Result ${idx + 1}:
Title: ${item.title}
Link: ${item.link}
Snippet: ${item.snippet}
Display Link: ${item.displayed_link || ''}
`).join("\n");
    
    console.log("[analyze-resume] Using Claude to extract professional info from SerpAPI results");
    
    const parsePrompt = `You are analyzing deep search results (from LinkedIn, company sites, university sites, etc.) to find ONE REAL professional.

Target: ${targetGroup || 'professionals with expertise in ' + researchInterests}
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
    
    const emailResults = await searchForEmail({
      name: name,
      company: organization.includes('University') || organization.includes('College') ? undefined : organization,
      university: organization.includes('University') || organization.includes('College') ? organization : undefined,
      title: title
    });
    
    console.log("[analyze-resume] Email search returned", emailResults.length, "results");
    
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

    const extractCompletion = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 500,
      temperature: 0.3,
      messages: [{ role: "user", content: extractPrompt }]
    });

    const extractText = extractCompletion.content?.find((block) => block.type === "text");
    const extractTextContent = extractText && extractText.type === "text" ? extractText.text : "";
    
    const extractJson = extractTextContent.match(/\{[\s\S]*\}/)?.[0];
    if (!extractJson) {
      throw new Error("Failed to extract user info");
    }
    
    const userInfo = JSON.parse(extractJson) as { name: string; email: string; researchInterests: string };
    console.log("[analyze-resume] User info:", userInfo);

    // Step 2: Search for professionals using SerpAPI
    console.log("[analyze-resume] Step 2: Searching for professionals using SerpAPI");
    
    if (!body.userId) {
      return NextResponse.json({ 
        error: "Missing userId", 
        details: "userId is required to avoid duplicate recommendations" 
      }, { status: 400 });
    }
    
    const professionalInfo = await searchForProfessional(
      userInfo.researchInterests,
      body.userId,
      anthropic,
      body.targetGroup,
      body.emailPurpose
    );

    // Step 2.5: Deep email search if not found
    if (!professionalInfo.email) {
      console.log("[analyze-resume] Step 2.5: Professional email not found, doing deep search...");
      const foundEmail = await searchForProfessionalEmail(
        professionalInfo.name,
        professionalInfo.title,
        anthropic
      );
      if (foundEmail) {
        professionalInfo.email = foundEmail;
      }
    }

    // Step 3: Generate personalized email based on USER INPUT
    console.log("[analyze-resume] Step 3: Generating personalized email");
    
    // Detect recipient type for template guidance (but prioritize user input)
    const recipientType = detectRecipientType({
      title: professionalInfo.title,
      research: professionalInfo.research,
      name: professionalInfo.name,
      url: professionalInfo.url
    });
    const templateGuidance = generateTemplateGuidance(recipientType);
    
    console.log("[analyze-resume] Detected recipient type:", recipientType);
    console.log("[analyze-resume] Target group:", body.targetGroup || "Not specified");
    console.log("[analyze-resume] Email purpose:", body.emailPurpose || "Not specified");
    
    // Build the email generation prompt with user input priority
    const hasUserInput = body.targetGroup || body.emailPurpose;
    
    const emailPrompt = `You are writing a professional outreach email.

RECIPIENT: ${professionalInfo.name} (${professionalInfo.title})
Their expertise: ${professionalInfo.research}

${hasUserInput ? `
**USER'S SPECIFIC INSTRUCTIONS (HIGHEST PRIORITY):**
${body.targetGroup ? `Target audience: ${body.targetGroup}` : ''}
${body.emailPurpose ? `Email purpose: ${body.emailPurpose}` : ''}

IMPORTANT: Follow the user's instructions closely. The template below is only a guideline if the user hasn't specified much.
` : ''}

${templateGuidance}

Based on this resume, create a HIGHLY PERSONALIZED email that:

1. **Length:** 110-150 words total (2 tight paragraphs, 5-6 sentences)
2. **Subject line:** Compelling and specific to their work
3. **Structure:**
   - Paragraph 1: Introduction + connection to their work on "${professionalInfo.research}"
   ${body.emailPurpose ? `- Focus on: ${body.emailPurpose}` : '- Paragraph 2: Your relevant experience + clear ask'}
4. **Tone:** Warm, professional, human — NOT corporate, NOT robotic
5. **Specificity:** Reference actual work from BOTH the recipient and the resume
6. **Call to action:** ${body.emailPurpose || 'Low-pressure invitation for brief conversation'}

The email MUST:
- ${body.emailPurpose ? `Achieve this goal: ${body.emailPurpose}` : 'Show genuine interest with specific connections'}
- Be concise (professionals need to actually READ it)
- Make authentic connections between their work and your background
- Be written in first person with natural language
- Reference ${professionalInfo.name}'s work specifically
- Be ready to send (complete and polished)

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
