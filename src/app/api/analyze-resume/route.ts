import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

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
};

async function searchForProfessors(
  researchInterests: string, 
  userId: string,
  anthropic: Anthropic,
  institution?: string,
  manualProfessorName?: string,
  startIndex: number = 1
): Promise<{ name: string; title: string; research: string; url: string; email?: string }> {
  const googleApiKey = process.env.GOOGLE_CUSTOM_SEARCH_API_KEY;
  const searchEngineId = process.env.GOOGLE_CUSTOM_SEARCH_ENGINE_ID;
  
  if (!googleApiKey || !searchEngineId) {
    console.error("[analyze-resume] Google Custom Search API not configured");
    throw new Error("Google Custom Search API not configured. Please set GOOGLE_CUSTOM_SEARCH_API_KEY and GOOGLE_CUSTOM_SEARCH_ENGINE_ID");
  }

  try {
    // Get previously used professors for this user to avoid duplicates
    const { adminDb } = await import("@/lib/firebase-admin");
    const usedProfessorsSnapshot = await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .select("professorName")
      .get();
    
    const usedProfessorNames = new Set(
      usedProfessorsSnapshot.docs
        .map(doc => doc.data().professorName)
        .filter(Boolean)
    );
    
    console.log("[analyze-resume] Previously used professors:", Array.from(usedProfessorNames));
    
    // Build search query based on manual search, research interests, and optional institution
    let searchQuery: string;
    if (manualProfessorName) {
      // Manual search for specific professor
      if (institution) {
        searchQuery = `${manualProfessorName} professor ${institution} faculty email contact`;
      } else {
        searchQuery = `${manualProfessorName} professor university faculty email contact`;
      }
      console.log("[analyze-resume] Manual search for professor:", manualProfessorName, "Query:", searchQuery);
    } else {
      // Auto search based on research interests
      if (institution) {
        searchQuery = `${researchInterests} professor ${institution} faculty computer science`;
        console.log("[analyze-resume] Searching Google for professors at", institution, ":", searchQuery);
      } else {
        searchQuery = `${researchInterests} professor university faculty computer science`;
        console.log("[analyze-resume] Searching Google for professors:", searchQuery);
      }
    }
    
    // Call Google Custom Search API
    const searchUrl = new URL("https://www.googleapis.com/customsearch/v1");
    searchUrl.searchParams.set("key", googleApiKey);
    searchUrl.searchParams.set("cx", searchEngineId);
    searchUrl.searchParams.set("q", searchQuery);
    searchUrl.searchParams.set("num", "10"); // Get top 10 results
    searchUrl.searchParams.set("start", startIndex.toString()); // Pagination support
    
    const response = await fetch(searchUrl.toString());
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("[analyze-resume] Google Custom Search API failed:", response.status, errorText);
      throw new Error(`Google Custom Search API failed: ${response.status}`);
    }
    
    const searchResults = await response.json();
    console.log("[analyze-resume] Google Search returned", searchResults.items?.length || 0, "results");
    
    if (!searchResults.items || searchResults.items.length === 0) {
      throw new Error("No search results found");
    }
    
    // Use Claude to extract professor information from search results
    const searchResultsText = searchResults.items
      .map((item: any, idx: number) => `
Result ${idx + 1}:
Title: ${item.title}
Link: ${item.link}
Snippet: ${item.snippet}
`)
      .join("\n");
    
    console.log("[analyze-resume] Using Claude to parse professor info from search results");
    
    const institutionInstructions = institution 
      ? `\nIMPORTANT: The professor MUST be from ${institution}. Only select professors affiliated with this institution.`
      : "";
    
    const manualSearchInstructions = manualProfessorName
      ? `\nMANUAL SEARCH: You are specifically looking for Professor ${manualProfessorName}. Extract their details from the search results.`
      : "";
    
    const parsePrompt = `You are analyzing Google search results for professors. Extract information about ONE REAL professor from these search results.

${manualProfessorName ? `Target professor: ${manualProfessorName}` : `Research interests to match: ${researchInterests}`}${institutionInstructions}${manualSearchInstructions}

CRITICAL INSTRUCTIONS:
1. Find a REAL professor's name from the search results
2. Look for faculty pages, university profiles, LinkedIn, or research lab pages
3. ${manualProfessorName ? `Focus on finding ${manualProfessorName}` : `AVOID these professors (already contacted): ${Array.from(usedProfessorNames).join(", ")}`}
4. Extract their ACTUAL name, university, research area, AND email address if available
5. ${institution ? `ONLY select professors from ${institution}` : "Extract university affiliation"}
6. Look for email addresses in the page snippets (usually in format: name@university.edu)
7. Return ONLY valid JSON - no additional text

Required JSON format:
{
  "name": "Dr. FirstName LastName or Professor FirstName LastName",
  "title": "Academic Title, University Name",
  "research": "Brief research focus${manualProfessorName ? "" : ` related to ${researchInterests}`}",
  "url": "Faculty page URL",
  "email": "professor@university.edu (if found, otherwise leave empty string)"
}

Search Results:
${searchResultsText}`;

    const parseCompletion = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 500,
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
    
    const professorData = JSON.parse(parseJson) as { 
      name: string; 
      title: string; 
      research: string; 
      url: string;
      email?: string;
    };
    
    // Validate the data
    if (!professorData.name || !professorData.title) {
      throw new Error("Missing required professor information");
    }
    
    // Check if this professor was already used (skip check for manual search)
    if (!manualProfessorName && usedProfessorNames.has(professorData.name)) {
      console.warn("[analyze-resume] Professor already used, trying again...");
      // Note: In production, you might want to retry with different search terms
      throw new Error("Professor already contacted");
    }
    
    // STRICT INSTITUTION VALIDATION: If institution specified, verify it's in the title
    if (institution) {
      const titleLower = professorData.title.toLowerCase();
      const institutionLower = institution.toLowerCase();
      
      // Check if the institution name appears in the title
      // Handle common variations (e.g., "UMD" vs "University of Maryland")
      const institutionKeywords = institutionLower.split(/\s+/).filter(word => 
        word.length > 3 && !['university', 'of', 'the'].includes(word)
      );
      
      const hasMatch = institutionKeywords.some(keyword => titleLower.includes(keyword)) || 
                       titleLower.includes(institutionLower);
      
      if (!hasMatch) {
        console.error(`[analyze-resume] ❌ Professor ${professorData.name} is not from ${institution}`);
        console.error(`[analyze-resume] Professor's affiliation: ${professorData.title}`);
        throw new Error(`Professor not from specified institution: ${institution}`);
      }
      
      console.log(`[analyze-resume] ✅ Verified professor is from ${institution}`);
    }
    
    console.log("[analyze-resume] ✅ Found professor:", professorData.name);
    if (professorData.email) {
      console.log("[analyze-resume] ✉️ Professor email:", professorData.email);
    } else {
      console.log("[analyze-resume] ⚠️ No email found for professor");
    }
    return professorData;
  } catch (error) {
    console.error("[analyze-resume] Search error:", error);
    throw error;
  }
}

// Dedicated function to search for professor email
async function searchForProfessorEmail(
  professorName: string,
  professorTitle: string,
  anthropic: Anthropic
): Promise<string | undefined> {
  const googleApiKey = process.env.GOOGLE_CUSTOM_SEARCH_API_KEY;
  const searchEngineId = process.env.GOOGLE_CUSTOM_SEARCH_ENGINE_ID;
  
  if (!googleApiKey || !searchEngineId) {
    console.error("[analyze-resume] Google Custom Search API not configured");
    return undefined;
  }

  try {
    // Extract university from title
    const universityMatch = professorTitle.match(/,\s*(.+?)(?:,|$)/);
    const university = universityMatch ? universityMatch[1].trim() : "";
    
    // Try multiple search strategies in order
    const searchStrategies = [
      // Strategy 1: Faculty page with email
      `${professorName} ${university} faculty page email`,
      // Strategy 2: Department directory
      `${professorName} ${university} computer science directory email contact`,
      // Strategy 3: University profile
      `"${professorName}" ${university} profile email`,
      // Strategy 4: Research lab or personal website
      `${professorName} ${university} research lab website contact`
    ];
    
    for (let i = 0; i < searchStrategies.length; i++) {
      const searchQuery = searchStrategies[i];
      console.log(`[analyze-resume] 🔍 Email search attempt ${i + 1}/${searchStrategies.length}:`, searchQuery);
      
      // Call Google Custom Search API
      const searchUrl = new URL("https://www.googleapis.com/customsearch/v1");
      searchUrl.searchParams.set("key", googleApiKey);
      searchUrl.searchParams.set("cx", searchEngineId);
      searchUrl.searchParams.set("q", searchQuery);
      searchUrl.searchParams.set("num", "10");
      
      const response = await fetch(searchUrl.toString());
      
      if (!response.ok) {
        console.error(`[analyze-resume] Email search strategy ${i + 1} API failed:`, response.status);
        continue; // Try next strategy
      }
      
      const searchResults = await response.json();
      console.log(`[analyze-resume] Strategy ${i + 1} returned`, searchResults.items?.length || 0, "results");
      
      if (!searchResults.items || searchResults.items.length === 0) {
        continue; // Try next strategy
      }
      
      // Use Claude to extract email from search results
      const searchResultsText = searchResults.items
        .map((item: any, idx: number) => `
Result ${idx + 1}:
Title: ${item.title}
Link: ${item.link}
Snippet: ${item.snippet}
`)
        .join("\n");
      
      const emailPrompt = `Extract the email address for Professor ${professorName} at ${university} from these search results.

CRITICAL INSTRUCTIONS:
1. Look for email addresses in format: name@university.edu or similar
2. The email MUST belong to ${professorName} specifically
3. Verify it's from ${university} domain
4. Common patterns: firstnamelastname@, flastname@, firstname.lastname@, etc.
5. If you find a valid email, return ONLY the email address as plain text (no quotes, no extra text)
6. If no email is found, return exactly: "NOT_FOUND"

Search Results:
${searchResultsText}`;

      const emailCompletion = await anthropic.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 200,
        temperature: 0,
        messages: [{ role: "user", content: emailPrompt }]
      });

      const emailText = emailCompletion.content?.find((block) => block.type === "text");
      const emailContent = emailText && emailText.type === "text" ? emailText.text.trim() : "";
      
      console.log(`[analyze-resume] Strategy ${i + 1} Claude response:`, emailContent);
      
      // Check if email was found
      if (emailContent && emailContent !== "NOT_FOUND" && emailContent.includes("@")) {
        // Extract just the email address (in case Claude added extra text)
        const emailMatch = emailContent.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
        if (emailMatch) {
          const email = emailMatch[1];
          // Verify email domain matches university (basic check)
          const universityDomainPart = university.toLowerCase().replace(/[^a-z]/g, '');
          const emailDomain = email.split('@')[1].toLowerCase();
          
          // If domain seems to match the university, accept it
          if (emailDomain.includes(universityDomainPart) || universityDomainPart.includes(emailDomain.split('.')[0])) {
            console.log("[analyze-resume] ✅ Found and verified professor email:", email);
            return email;
          } else {
            console.log(`[analyze-resume] ⚠️ Email domain mismatch: ${emailDomain} doesn't match ${university}`);
            // Continue to try next strategy
          }
        }
      }
    }
    
    console.log("[analyze-resume] ❌ No email found after all search strategies");
    return undefined;
  } catch (error) {
    console.error("[analyze-resume] Email search error:", error);
    return undefined;
  }
}

type AnalyzeResumeRequestBody = AnalyzeResumeBody & {
  userId?: string;
  institution?: string;
  professorName?: string;  // For manual professor search
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnalyzeResumeRequestBody;

  if (!body?.resumeText) {
      console.error("[analyze-resume] Missing resumeText in request body");
      return NextResponse.json({ 
        error: "Missing resume text", 
        details: "Please provide resumeText in the request body" 
      }, { status: 400 });
    }

    if (!body.resumeText.trim()) {
      console.error("[analyze-resume] Empty resumeText provided");
      return NextResponse.json({ 
        error: "Empty resume text", 
        details: "The resume text cannot be empty" 
      }, { status: 400 });
  }

  const apiKey = process.env.CLAUDE_API_KEY;
  if (!apiKey) {
      console.error("[analyze-resume] CLAUDE_API_KEY not configured");
      return NextResponse.json({ 
        error: "API configuration error", 
        details: "Claude API key is not configured. Please set CLAUDE_API_KEY in environment variables." 
      }, { status: 500 });
    }

    const anthropic = new Anthropic({ apiKey });
    
    console.log("[analyze-resume] Step 1: Extracting research interests with Claude");

    // First, extract user info and research interests
    const extractPrompt = `Analyze this resume and extract:
1. The person's name
2. Their email address
3. Their main research interests and skills (summarize in 2-3 keywords)

Return ONLY valid JSON with these fields:
- name
- email  
- researchInterests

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

    // Step 2: Search for professors using Google Custom Search
    console.log("[analyze-resume] Step 2: Searching for relevant professors using Google Custom Search");
    
    if (!body.userId) {
      console.error("[analyze-resume] Missing userId - cannot track used professors");
      return NextResponse.json({ 
        error: "Missing userId", 
        details: "userId is required to avoid duplicate professor recommendations" 
      }, { status: 400 });
    }
    
    // Retry logic: Try up to 3 times to find a suitable professor
    let professorInfo;
    let lastError: Error | null = null;
    const maxRetries = 3;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[analyze-resume] Search attempt ${attempt}/${maxRetries}`);
        // Use pagination: attempt 1 gets results 1-10, attempt 2 gets 11-20, attempt 3 gets 21-30
        const startIndex = (attempt - 1) * 10 + 1;
        professorInfo = await searchForProfessors(
          userInfo.researchInterests, 
          body.userId, 
          anthropic,
          body.institution,
          body.professorName,
          startIndex
        );
        // Success! Break out of retry loop
        break;
      } catch (error) {
        lastError = error as Error;
        console.error(`[analyze-resume] Attempt ${attempt} failed:`, (error as Error).message);
        
        // Don't retry for manual professor search or if it's the last attempt
        if (body.professorName || attempt === maxRetries) {
          break;
        }
        
        // For institution mismatch or already contacted professor, retry with next page
        console.log(`[analyze-resume] Retrying search with next page of results (attempt ${attempt + 1}/${maxRetries})...`);
        // Small delay before retry
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
    
    // If all attempts failed, return error
    if (!professorInfo && lastError) {
      const errorMessage = lastError.message.includes("institution") 
        ? `Unable to find a professor from ${body.institution} after ${maxRetries} attempts. Please try a different institution or search without specifying one.`
        : lastError.message.includes("already contacted")
        ? `All matching professors have already been contacted. Try searching for a specific professor or expanding your research interests.`
        : `Unable to find a suitable professor: ${lastError.message}`;
      
      return NextResponse.json({ 
        error: "Professor search failed", 
        details: errorMessage 
      }, { status: 400 });
    }
    
    if (!professorInfo) {
      return NextResponse.json({ 
        error: "Professor search failed", 
        details: "Unable to find a suitable professor after multiple attempts." 
      }, { status: 400 });
    }

    // Step 2.5: If email not found, do a dedicated email search
    if (!professorInfo.email) {
      console.log("[analyze-resume] Step 2.5: Professor email not found, searching specifically for email...");
      const foundEmail = await searchForProfessorEmail(
        professorInfo.name,
        professorInfo.title,
        anthropic
      );
      if (foundEmail) {
        professorInfo.email = foundEmail;
      }
    }
    
    // CRITICAL: Require email to be found (unless it's a manual professor search where user will add it later)
    if (!professorInfo.email && !body.professorName) {
      console.error("[analyze-resume] ❌ No email found for professor after extensive search");
      return NextResponse.json({ 
        error: "No professor email found", 
        details: `Unable to find a contact email for ${professorInfo.name}. Please try again or manually search for a specific professor.` 
      }, { status: 400 });
    }

    // Step 3: Generate personalized email TO THE PROFESSOR
    console.log("[analyze-resume] Step 3: Generating personalized email to", professorInfo.name);
    
    const emailPrompt = `You are writing a professional outreach email for academic research collaboration.

IMPORTANT: You are writing TO Professor ${professorInfo.name} (${professorInfo.title}) who researches ${professorInfo.research}.

Based on this resume, create a HIGHLY PERSONALIZED email that:

1. Has a compelling subject line that specifically mentions the professor's research area: "${professorInfo.research}"
2. Addresses the professor by name: "Dear Professor ${professorInfo.name.replace('Dr. ', '')},"
3. Contains 3-4 well-structured body paragraphs:
   
   Paragraph 1: Brief introduction with the student's name, current role/education, and express specific interest in the professor's work on ${professorInfo.research}
   
   Paragraph 2: Explain WHY you're specifically interested in their research on ${professorInfo.research}. Make a connection between your background and their work.
   
   Paragraph 3: Highlight relevant skills, experiences, and accomplishments from your resume that would be valuable for research in ${professorInfo.research}
   
   Paragraph 4: Express genuine interest in potential research collaboration, asking about opportunities to contribute to their lab or discuss their work

4. Professional closing: "Best regards," or "Sincerely,"
5. Signature with the student's full name

The email MUST:
- Be warm and professional
- Be written in first person
- Show GENUINE and SPECIFIC interest in Professor ${professorInfo.name}'s research on ${professorInfo.research}
- Be ready to send (complete and polished)
- Clearly reference the professor's name and research area multiple times

Return ONLY valid JSON with these fields:
- subject (ONLY the subject line text, without "Subject:" prefix)
- body (ONLY the email body with greeting, paragraphs, closing, and signature - NO subject line)
- name (student's full name from resume)
- email (student's email from resume)
- professorName ("${professorInfo.name}")
- professorTitle ("${professorInfo.title}")
- professorResearch ("${professorInfo.research}")
- professorEmail ("${professorInfo.email || ""}")
- professorUrl ("${professorInfo.url}")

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
    
    // Ensure professor email and URL are included from the search results
    if (!parsed.professorEmail && professorInfo.email) {
      parsed.professorEmail = professorInfo.email;
    }
    if (!parsed.professorUrl) {
      parsed.professorUrl = professorInfo.url;
    }
    
    // Create emailTemplate from subject and body for backwards compatibility
    if (parsed.subject && parsed.body) {
      parsed.emailTemplate = `Subject: ${parsed.subject}\n\n${parsed.body}`;
    } else if (parsed.emailTemplate) {
      // If Claude still returns emailTemplate, parse it to extract subject and body
      const subjectMatch = parsed.emailTemplate.match(/^Subject:\s*(.+?)[\r\n]+/i);
      if (subjectMatch) {
        parsed.subject = subjectMatch[1].trim();
        parsed.body = parsed.emailTemplate.replace(/^Subject:\s*.+?[\r\n]+/i, "").trim();
      } else {
        // If no subject found, use the whole thing as body
        parsed.body = parsed.emailTemplate;
        parsed.subject = `Research Collaboration Interest - ${professorInfo.research}`;
      }
    }
    
    console.log("[analyze-resume] ✅ Generated personalized email to professor:", parsed.professorName);
    console.log("[analyze-resume] Professor details:", {
      name: parsed.professorName,
      title: parsed.professorTitle,
      research: parsed.professorResearch,
      email: parsed.professorEmail || "(not found)",
      url: parsed.professorUrl
    });
    console.log("[analyze-resume] Subject:", parsed.subject);

    return NextResponse.json({ success: true, info: parsed });
  } catch (error) {
    console.error("[analyze-resume] Failed to analyze resume:", error);
    
    // Provide more specific error messages
    let errorMessage = "Failed to analyze resume";
    let errorDetails = "An unexpected error occurred while analyzing your resume.";
    
    if (error instanceof Error) {
      errorDetails = error.message;
      
      // Check for specific error types
      if (error.message.includes("API key")) {
        errorMessage = "API configuration error";
        errorDetails = "The Claude API key is invalid or not properly configured.";
      } else if (error.message.includes("network") || error.message.includes("fetch")) {
        errorMessage = "Network error";
        errorDetails = "Could not connect to the AI service. Please check your internet connection.";
      } else if (error.message.includes("JSON") || error.message.includes("parse")) {
        errorMessage = "Response parsing error";
        errorDetails = "Received an invalid response from the AI service. Please try again.";
      }
    }
    
    return NextResponse.json({ 
      error: errorMessage, 
      details: errorDetails
    }, { status: 500 });
  }
}


