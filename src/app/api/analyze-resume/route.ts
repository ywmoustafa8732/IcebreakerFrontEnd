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
type SpecificPersonTarget = {
  name: string;
  company?: string;
  rawInput?: string;
};

async function searchForProfessional(
  researchInterests: string,
  userId: string,
  anthropic: Anthropic,
  targetGroup?: string,
  emailPurpose?: string,
  specificPerson?: SpecificPersonTarget | null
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
    if (specificPerson) {
      console.log("[analyze-resume] Specific person requested:", specificPerson.name, specificPerson.company ? `(${specificPerson.company})` : "");
    }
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
    
    let searchResults: Array<{ title: string; link: string; snippet: string; displayed_link?: string }> = [];
    
    // Use Google Custom Search API as primary search method
    console.log("[analyze-resume] Using Google Custom Search API for professional search");
    console.log("[analyze-resume] Target group:", completeTargetGroup);
    console.log("[analyze-resume] Research interests:", researchInterests);
    
    try {
      if (specificPerson) {
        console.log("[analyze-resume] Performing name-targeted search for specific person");
        const nameResults = await searchProfessionalWithGoogle({
          name: specificPerson.name,
          company: specificPerson.company,
          targetGroup: completeTargetGroup,
          researchInterests
        });
        searchResults.push(...nameResults);

        if (nameResults.length < 5 && completeTargetGroup) {
          console.log("[analyze-resume] Augmenting results with broader target group search");
          const supplemental = await searchProfessionalWithGoogle({
            targetGroup: completeTargetGroup,
            researchInterests
          });
          searchResults.push(...supplemental);
        }
      } else {
        // Use Google Custom Search API
        searchResults = await searchProfessionalWithGoogle({
          targetGroup: completeTargetGroup,
          researchInterests: researchInterests
        });
      }
      console.log("[analyze-resume] Google Custom Search found", searchResults.length, "results");
    } catch (error) {
      console.error("[analyze-resume] Google Custom Search failed:", error);
      throw error;
    }

    if (searchResults.length === 0) {
      throw new Error(specificPerson
        ? `No search results found for ${specificPerson.name}. Double-check their spelling or company.`
        : "No search results found. Try being more specific with your target group.");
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

    const targetDescription = specificPerson
      ? `${specificPerson.name}${specificPerson.company ? ` at ${specificPerson.company}` : ''}`
      : completeTargetGroup || `professionals with expertise in ${researchInterests || 'the user’s interests'}`;
    const resumeFocusDescription = researchInterests ? `Focus keywords from the user's background: ${researchInterests}` : '';
    const intentDescription = emailPurpose ? `User-stated purpose for contacting them: ${emailPurpose}` : '';

    const parsePrompt = `You are analyzing search results to find ONE REAL professional who matches the target audience.

TARGET AUDIENCE: ${targetDescription}
${requiredInstitution ? `\nREQUIRED ORGANIZATION: ${requiredInstitution} — MUST work at this company/institution.` : ''}
${resumeFocusDescription ? `\n${resumeFocusDescription}` : ''}
${intentDescription ? `\n${intentDescription}` : ''}

YOUR TASK:
1. **Find a REAL person** with a full name (first + last name) from the search results
${specificPerson ? `   - User specifically requested: ${specificPerson.name}${specificPerson.company ? ` at ${specificPerson.company}` : ''}\n   - Only return this person if you find them, otherwise return "NOT_FOUND"` : '   - Look for professionals matching the target role/industry'}
2. **Prioritize these sources:**
   - LinkedIn profiles (most reliable for current info)
   - Official company "Team" or "About" pages
   - University faculty directories
   - Professional profiles on company websites
3. **Skip these people** (already contacted): ${Array.from(usedNames).join(", ") || "none"}
4. **Extract key info:**
   - Full name (First Last)
   - Current title and company (be specific: "VP of Investment Banking, Goldman Sachs")
   - What they work on (their focus area, not just job title)
   - Profile URL (LinkedIn preferred)
   - Email if visible in snippet
5. **Quality check:**
   - Name must be 2+ words (first + last minimum)
   - Title must include both role AND company
   - Must clearly match target audience${requiredInstitution ? ` and work at ${requiredInstitution}` : ''}

RETURN ONLY THIS JSON (no extra text):
{
  "name": "FirstName LastName",
  "title": "Role, Company Name",
  "research": "What they focus on (e.g., 'M&A deals in tech sector', 'machine learning research', etc.)",
  "url": "https://profile-url",
  "email": "email@domain.com (or leave empty)"
}

${specificPerson ? 'If you cannot confidently identify the requested person, return {"name": "NOT_FOUND", "title": "", "research": "", "url": "", "email": ""}' : 'If no suitable match found, return {"name": "NOT_FOUND", "title": "", "research": "", "url": "", "email": ""}'}

SEARCH RESULTS TO ANALYZE:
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

    if (specificPerson) {
      if (professionalData.name === "NOT_FOUND") {
        throw new Error(`Could not confirm the requested contact ${specificPerson.name}`);
      }
      if (!namesMatch(professionalData.name, specificPerson.name)) {
        console.warn(`[analyze-resume] Returned person "${professionalData.name}" does not match requested "${specificPerson.name}"`);
        throw new Error("Specific person mismatch");
      }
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
 * Deep email search using multiple strategies
 * Tries harder with more sources and patterns
 */
async function searchForProfessionalEmail(
  name: string,
  title: string,
  url: string,
  anthropic: Anthropic
): Promise<string | undefined> {
  try {
    // Extract organization from title
    const orgMatch = title.match(/,\s*(.+?)(?:,|$)/);
    const organization = orgMatch ? orgMatch[1].trim() : "";
    const isUniversity = organization.includes('University') || organization.includes('College') || organization.includes('Institute');
    
    console.log("[analyze-resume] DEEP email search for:", name, "at", organization);
    
    // STRATEGY 1: Try to fetch their faculty/profile page directly
    let directPageContent = '';
    if (url && !url.includes('linkedin.com')) {
      try {
        console.log("[analyze-resume] Strategy 1: Fetching profile page directly:", url);
        const response = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: AbortSignal.timeout(5000)
        });
        
        if (response.ok) {
          const html = await response.text();
          // Extract email directly from page
          const emailMatches = html.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/g);
          if (emailMatches) {
            console.log(`[analyze-resume] Found ${emailMatches.length} potential emails on page`);
            // Filter for relevant domain
            for (const email of emailMatches) {
              if (isUniversity && email.includes('.edu')) {
                console.log("[analyze-resume] ✅ Found .edu email on profile page:", email);
                return email;
              }
              if (email.toLowerCase().includes(organization.toLowerCase().split(' ')[0].toLowerCase())) {
                console.log("[analyze-resume] ✅ Found matching email on profile page:", email);
                return email;
              }
            }
          }
          directPageContent = html.substring(0, 2000); // Keep first 2000 chars for Claude
        }
      } catch (error) {
        console.log("[analyze-resume] Strategy 1 failed:", error instanceof Error ? error.message : 'Unknown');
      }
    }
    
    // STRATEGY 2: Enhanced Google search with multiple queries
    console.log("[analyze-resume] Strategy 2: Multiple Google searches");
    const nameParts = name.split(' ');
    const firstName = nameParts[0];
    const lastName = nameParts[nameParts.length - 1];
    
    const searchQueries = [
      `"${name}" "${organization}" email`,
      `"${name}" "${organization}" contact`,
      `${firstName} ${lastName} ${organization} @`,
      `"${name}" ${organization} faculty page`,
      `"${name}" ${organization} staff directory`,
      `site:${organization.toLowerCase().replace(/\s+/g, '')}.edu "${name}"`,
    ];
    
    if (isUniversity) {
      searchQueries.push(
        `"${name}" ${organization} @edu`,
        `"${lastName}@" ${organization}`,
        `"${firstName}.${lastName}@" ${organization}`,
      );
    }
    
    const allEmailResults: any[] = [];
    
    try {
      for (let i = 0; i < Math.min(searchQueries.length, 6); i++) {
        if (i > 0) await new Promise(resolve => setTimeout(resolve, 300));
        
        const results = await searchForEmailWithGoogle({
          name: name,
          company: !isUniversity ? organization : undefined,
          university: isUniversity ? organization : undefined,
        });
        allEmailResults.push(...results);
        
        // Stop if we have enough results
        if (allEmailResults.length >= 25) break;
      }
      console.log(`[analyze-resume] Google search found ${allEmailResults.length} total results`);
    } catch (error) {
      console.log("[analyze-resume] Strategy 2 error:", error);
    }
    
    // STRATEGY 3: Try common email patterns for universities
    if (isUniversity && allEmailResults.length === 0) {
      console.log("[analyze-resume] Strategy 3: Testing common university email patterns");
      const domain = organization.toLowerCase().replace(/\s+/g, '').replace(/university|college|institute/gi, '') + '.edu';
      const patterns = [
        `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${domain}`,
        `${firstName.toLowerCase()}${lastName.toLowerCase()}@${domain}`,
        `${firstName.charAt(0).toLowerCase()}${lastName.toLowerCase()}@${domain}`,
        `${lastName.toLowerCase()}@${domain}`,
      ];
      
      // Just return the most likely pattern for verification
      console.log(`[analyze-resume] Most likely pattern: ${patterns[0]}`);
      return patterns[0];
    }
    
    // Use Claude to extract email from all collected data
    if (allEmailResults.length > 0 || directPageContent) {
      const emailResultsText = allEmailResults.slice(0, 15).map((item, idx) => `
Result ${idx + 1}:
Title: ${item.title}
Link: ${item.link}
Snippet: ${item.snippet}
`).join("\n");
      
      const emailPrompt = `Extract the email address for ${name} at ${organization} from these sources.

${directPageContent ? `\nPROFILE PAGE CONTENT:\n${directPageContent}\n` : ''}

SEARCH RESULTS:
${emailResultsText}

INSTRUCTIONS:
1. Look for email addresses in format: name@domain.com or name@domain.edu
2. The email MUST belong to ${name} specifically
3. Common patterns: ${firstName.toLowerCase()}.${lastName.toLowerCase()}@, ${firstName.charAt(0).toLowerCase()}${lastName.toLowerCase()}@
4. If you find a valid email, return ONLY the email address (no quotes, no extra text)
5. If no email found, return: "NOT_FOUND"

Email address:`;

      const emailCompletion = await anthropic.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 200,
        temperature: 0,
        messages: [{ role: "user", content: emailPrompt }]
      });

      const emailText = emailCompletion.content?.find((block) => block.type === "text");
      const emailContent = emailText && emailText.type === "text" ? emailText.text.trim() : "";
      
      console.log("[analyze-resume] Claude extraction result:", emailContent);
      
      if (emailContent && emailContent !== "NOT_FOUND" && emailContent.includes("@")) {
        const emailMatch = emailContent.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/);
        if (emailMatch) {
          const email = emailMatch[1];
          console.log("[analyze-resume] ✅ Found email from Claude:", email);
          return email;
        }
      }
    }
    
    console.log("[analyze-resume] ❌ All email search strategies exhausted");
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

function normalizeInstitutionName(name?: string | null): string | null {
  if (!name) return null;
  return name
    .replace(/\bUMD\b/gi, "University of Maryland")
    .replace(/\bMIT\b/gi, "Massachusetts Institute of Technology")
    .replace(/\bCMU\b/gi, "Carnegie Mellon University")
    .replace(/\bUCLA\b/gi, "University of California Los Angeles")
    .replace(/\bUCSD\b/gi, "University of California San Diego")
    .replace(/\bUT Austin\b/gi, "University of Texas at Austin")
    .trim();
}

function buildTargetVariants(
  originalTarget?: string,
  emailPurpose?: string,
  researchInterests?: string
): string[] {
  const variants: string[] = [];
  const cleanedOriginal = originalTarget?.trim();
  if (cleanedOriginal) {
    variants.push(cleanedOriginal);
  }

  const institution = normalizeInstitutionName(extractInstitution(originalTarget || "") || extractInstitution(emailPurpose || ""));

  const baseAudience = cleanedOriginal
    ?.replace(/\bprofessors?\b/gi, "")
    .replace(/\bfaculty\b/gi, "")
    .replace(/\binstructors?\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  const descriptors: string[] = [];
  if (cleanedOriginal?.toLowerCase().includes("business") || emailPurpose?.toLowerCase().includes("business")) {
    descriptors.push("business", "finance", "management", "entrepreneurship");
  }
  if (cleanedOriginal?.toLowerCase().includes("engineering") || researchInterests?.toLowerCase().includes("engineer")) {
    descriptors.push("engineering", "technology", "innovation");
  }

  const normalizedInstitution = institution ?? (baseAudience ? extractCompanyName(baseAudience) : null);
  const institutionLabel = normalizedInstitution || "";
  const schoolVariants: string[] = [];

  if (normalizedInstitution) {
    const lower = normalizedInstitution.toLowerCase();
    if (lower.includes("university of maryland")) {
      schoolVariants.push("Robert H. Smith School of Business", "Smith School of Business");
    }
    if (lower.includes("harvard")) {
      schoolVariants.push("Harvard Business School");
    }
    if (lower.includes("stanford")) {
      schoolVariants.push("Stanford Graduate School of Business");
    }
  }

  const baseLabels = [
    "professors",
    "faculty",
    "adjunct faculty",
    "department leadership",
    "program directors"
  ];

  const combinedDescriptors = descriptors.length ? descriptors : [baseAudience || "business"];

  combinedDescriptors.forEach((descriptor) => {
    baseLabels.forEach((role) => {
      if (institutionLabel) {
        variants.push(`${descriptor} ${role} at ${institutionLabel}`.trim());
      }
      schoolVariants.forEach((school) => {
        variants.push(`${descriptor} ${role} at ${school}`.trim());
      });
    });
  });

  if (institutionLabel && !variants.some((v) => v.toLowerCase().includes(institutionLabel.toLowerCase()))) {
    variants.push(`${institutionLabel} faculty`.trim());
  }

  if (researchInterests) {
    descriptors.slice(0, 2).forEach((descriptor) => {
      variants.push(`${descriptor} experts in ${researchInterests}`.trim());
    });
  }

  const uniqueVariants = Array.from(
    new Set(variants.filter((value) => typeof value === "string" && value.trim().length > 0))
  );

  return uniqueVariants.length ? uniqueVariants : cleanedOriginal ? [cleanedOriginal] : [];
}

/**
 * Fetch and extract relevant content from a web page for richer context
 * Returns summary of what the person does based on their profile page
 */
async function fetchProfileContext(url: string, personName: string): Promise<string | null> {
  try {
    console.log(`[analyze-resume] Fetching profile context from: ${url}`);
    
    // Skip certain domains that don't allow scraping or are unhelpful
    const skipDomains = ['linkedin.com/in/', 'twitter.com', 'x.com', 'facebook.com'];
    if (skipDomains.some(domain => url.includes(domain))) {
      console.log(`[analyze-resume] Skipping profile fetch for ${url} (unsupported domain)`);
      return null;
    }
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      signal: AbortSignal.timeout(5000) // 5 second timeout
    });
    
    if (!response.ok) {
      console.log(`[analyze-resume] Failed to fetch ${url}: ${response.status}`);
      return null;
    }
    
    const html = await response.text();
    
    // Extract text content (simple approach - remove HTML tags)
    const textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Find relevant sections around the person's name
    const nameParts = personName.split(' ');
    const lastName = nameParts[nameParts.length - 1];
    const relevantStart = textContent.toLowerCase().indexOf(lastName.toLowerCase());
    
    if (relevantStart === -1) {
      console.log(`[analyze-resume] Could not find ${personName} in page content`);
      return null;
    }
    
    // Extract ~500 characters around the name mention
    const contextStart = Math.max(0, relevantStart - 200);
    const contextEnd = Math.min(textContent.length, relevantStart + 800);
    const context = textContent.substring(contextStart, contextEnd);
    
    console.log(`[analyze-resume] ✅ Extracted profile context (${context.length} chars)`);
    return context;
  } catch (error) {
    console.log(`[analyze-resume] Error fetching profile: ${error instanceof Error ? error.message : 'Unknown'}`);
    return null;
  }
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
  const titleLower = (professionalInfo.title || '').toLowerCase();
  const urlLower = (professionalInfo.url || '').toLowerCase();
  
  // Check if institution appears in title or URL
  const inTitle = titleLower.includes(requiredInstitution.toLowerCase()) ||
                  titleLower.replace(/[^a-z0-9]/g, '').includes(normalizedRequired);
  const inUrl = urlLower.includes(requiredInstitution.toLowerCase()) ||
                urlLower.replace(/[^a-z0-9]/g, '').includes(normalizedRequired);
  
  return inTitle || inUrl;
}

const GENERIC_ROLE_WORDS = new Set([
  "banker",
  "bankers",
  "engineer",
  "engineers",
  "scientist",
  "scientists",
  "professor",
  "professors",
  "recruiter",
  "recruiters",
  "professional",
  "professionals",
  "student",
  "students",
  "team",
  "researchers",
  "people",
  "analyst",
  "analysts",
  "consultant",
  "consultants"
]);

function namesMatch(foundName: string, requestedName: string): boolean {
  const normalize = (name: string) => name.toLowerCase().replace(/[^a-z]/g, "");
  return normalize(foundName).includes(normalize(requestedName)) || normalize(requestedName).includes(normalize(foundName));
}

// Known company names to avoid treating as person names
const KNOWN_COMPANIES = new Set([
  "goldman sachs", "morgan stanley", "jp morgan", "jpmorgan", "bank of america",
  "citigroup", "citi", "wells fargo", "barclays", "credit suisse", "ubs",
  "deutsche bank", "hsbc", "google", "microsoft", "amazon", "meta", "facebook",
  "apple", "netflix", "tesla", "uber", "airbnb", "stripe", "salesforce",
  "oracle", "ibm", "intel", "nvidia", "amd", "blackrock", "vanguard",
  "mckinsey", "bcg", "bain", "deloitte", "pwc", "kpmg", "ey"
]);

function detectSpecificPersonTarget(input?: string): SpecificPersonTarget | null {
  if (!input) return null;

  const cleaned = input
    .replace(/email\s+/gi, "")
    .replace(/contact\s+/gi, "")
    .replace(/reach out to\s+/gi, "")
    .replace(/connect with\s+/gi, "")
    .replace(/message\s+/gi, "")
    .trim();

  // Check if this is a known company name - if so, don't treat as specific person
  const lowerCleaned = cleaned.toLowerCase();
  for (const company of KNOWN_COMPANIES) {
    if (lowerCleaned.includes(company)) {
      console.log(`[analyze-resume] Detected company name "${company}" in input, not treating as specific person`);
      return null;
    }
  }

  const nameMatches = Array.from(cleaned.matchAll(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3})/g))
    .map(match => match[1].trim())
    .filter(candidate => {
      const words = candidate.split(/\s+/);
      if (words.length < 2 || words.length > 4) return false;
      
      // Check if any word is a known company
      for (const word of words) {
        if (KNOWN_COMPANIES.has(word.toLowerCase())) {
          return false;
        }
      }
      
      return words.every(word => {
        const lower = word.toLowerCase();
        return word[0] === word[0].toUpperCase() && word.slice(1) === word.slice(1).toLowerCase() && !GENERIC_ROLE_WORDS.has(lower);
      });
    });

  if (nameMatches.length === 0) {
    return null;
  }

  // Choose the longest candidate (most specific)
  const name = nameMatches.sort((a, b) => b.length - a.length)[0];

  if (!name) {
    return null;
  }

  const companyMatch = cleaned.match(/(?:at|@|from)\s+([A-Za-z0-9&.,\-\s]+)$/i);
  const company = companyMatch ? companyMatch[1]
    .replace(/LinkedIn|profile|email/gi, "")
    .trim() : undefined;

  return {
    name,
    company: company && company.length > 1 ? company : undefined,
    rawInput: input
  };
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
    
    const specificPerson = detectSpecificPersonTarget(body.targetGroup);
    if (specificPerson) {
      console.log("[analyze-resume] Specific person mode enabled for:", specificPerson.name, specificPerson.company ? `(${specificPerson.company})` : "");
    }

    const targetVariants = buildTargetVariants(body.targetGroup, body.emailPurpose, userInfo.researchInterests);
    if (targetVariants.length) {
      console.log("[analyze-resume] Target group variants:", targetVariants);
    }

    // Try up to 10 different professionals until we find one with a verified email
    // Increased from 5 to work harder at finding emails
    let professionalInfo: { name: string; title: string; research: string; url: string; email?: string } | null = null;
    let fallbackProfessional: {
      info: { name: string; title: string; research: string; url: string; email?: string };
      email: string;
      score: number;
      reason: string;
    } | null = null;
    let attemptCount = 0;
    const maxAttempts = specificPerson ? 1 : 10;
    
    while (attemptCount < maxAttempts) {
      attemptCount++;
      console.log(`[analyze-resume] Attempt ${attemptCount}/${maxAttempts}: Finding professional...`);
      
      const currentTargetGroup =
        specificPerson
          ? body.targetGroup
          : targetVariants[Math.min(attemptCount - 1, targetVariants.length - 1)] || body.targetGroup;
      if (currentTargetGroup && currentTargetGroup !== body.targetGroup) {
        console.log(`[analyze-resume] Using broadened target group: ${currentTargetGroup}`);
      }

      try {
        professionalInfo = await searchForProfessional(
          userInfo.researchInterests,
          body.userId,
          anthropic,
          currentTargetGroup,
          body.emailPurpose,
          specificPerson
        );
      } catch (error) {
        // Comprehensive error handling with specific retry logic
        if (error instanceof Error) {
          const errorMsg = error.message;
          
          // Recoverable errors - try next professional
          const recoverableErrors = [
            'required institution',
            'already contacted', 
            'Could not extract JSON',
            'Missing required professional information',
            'Specific person mismatch',
            'Professional not at required institution'
          ];
          
          if (recoverableErrors.some(msg => errorMsg.includes(msg))) {
            console.log(`[analyze-resume] Recoverable error: ${errorMsg}, trying next professional...`);
            continue;
          }
          
          // Specific person not found - stop searching
          if (specificPerson && (errorMsg.includes('Could not confirm') || errorMsg.includes('No search results'))) {
            console.log(`[analyze-resume] Cannot find specific person: ${errorMsg}`);
            break;
          }
          
          // API rate limit or overload - wait and retry
          if (errorMsg.includes('rate limit') || errorMsg.includes('429') || errorMsg.includes('overloaded')) {
            console.log(`[analyze-resume] API rate limit hit, waiting before retry...`);
            await new Promise(resolve => setTimeout(resolve, 2000));
            continue;
          }
        }
        
        // Unrecoverable error - propagate
        console.error(`[analyze-resume] Unrecoverable error:`, error);
        throw error;
      }
      
      // If we couldn't find any professional, stop
      if (!professionalInfo) {
        console.log("[analyze-resume] No more professionals found");
        break;
      }
      
      console.log(`[analyze-resume] Found: ${professionalInfo.name} (${professionalInfo.title})`);

      if (!professionalInfo.research) {
        professionalInfo.research = professionalInfo.title || body.targetGroup || userInfo.researchInterests || "";
      }
      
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
          const confidence = verification.score ?? 0;
          const isAcceptable =
            verification.isValid ||
            (verification.status === "accept_all" && confidence >= 90);

          if (isAcceptable) {
            verifiedEmail = hunterEmail;
            professionalInfo.email = hunterEmail;
            console.log(
              `[analyze-resume] ✅ Hunter.io accepted email (${verification.status}, score ${confidence}): ${hunterEmail}`
            );
          } else {
            console.log(
              `[analyze-resume] ⚠️ Hunter.io found email but verification failed (${verification.status}, score ${confidence})`
            );
            if (
              confidence >= 60 &&
              (!fallbackProfessional || confidence > fallbackProfessional.score)
            ) {
              fallbackProfessional = {
                info: { ...professionalInfo, email: hunterEmail },
                email: hunterEmail,
                score: confidence,
                reason: `Hunter.io status ${verification.status} (score ${confidence})`
              };
            }
          }
        }
      }

      // Step 2.6: Fallback to deep search with multiple strategies if Hunter.io didn't find email
      if (!verifiedEmail) {
        console.log(`[analyze-resume] Step 2.6 (Attempt ${attemptCount}): Trying DEEP multi-strategy email search...`);
        const foundEmail = await searchForProfessionalEmail(
          professionalInfo.name,
          professionalInfo.title,
          professionalInfo.url,
          anthropic
        );
        if (foundEmail) {
          // Verify email found by SerpAPI
          console.log(`[analyze-resume] SerpAPI found potential email, verifying with Hunter.io...`);
          const verification = await verifyEmailWithHunter(foundEmail);
          const confidence = verification.score ?? 0;
          const isAcceptable =
            verification.isValid ||
            (verification.status === "accept_all" && confidence >= 90);

          if (isAcceptable) {
            verifiedEmail = foundEmail;
            professionalInfo.email = foundEmail;
            console.log(
              `[analyze-resume] ✅ SerpAPI email accepted (${verification.status}, score ${confidence}): ${foundEmail}`
            );
          } else {
            console.log(
              `[analyze-resume] ⚠️ SerpAPI email verification failed (${verification.status}, score ${confidence})`
            );
            if (
              confidence >= 60 &&
              (!fallbackProfessional || confidence > fallbackProfessional.score)
            ) {
              fallbackProfessional = {
                info: { ...professionalInfo, email: foundEmail },
                email: foundEmail,
                score: confidence,
                reason: `SerpAPI/Hunter status ${verification.status} (score ${confidence})`
              };
            }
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

      if (!specificPerson) {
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
      } else {
        console.log("[analyze-resume] Specific person requested; will not mark as skipped to allow future retries.");
      }
    }
    
    if ((!professionalInfo || !professionalInfo.email) && fallbackProfessional) {
      professionalInfo = { ...fallbackProfessional.info, email: fallbackProfessional.email };
      console.log(
        `[analyze-resume] ⚠️ Using fallback email (${fallbackProfessional.reason}). Score ${fallbackProfessional.score}.`
      );
    }

    // Step 2.7: Check if we found a professional with verified email
    if (!professionalInfo || !professionalInfo.email) {
      console.log(`[analyze-resume] ❌ No verified email found after ${attemptCount} attempts`);
      if (specificPerson) {
        return NextResponse.json({
          error: "Contact not found",
          details: `We searched extensively but couldn't find a verified email for ${specificPerson.name}. Their email may not be publicly available. Try searching for a different person or contact them through LinkedIn.`
        }, { status: 404 });
      }
      return NextResponse.json({ 
        error: "No verified email found", 
        details: `We searched ${attemptCount} professionals across multiple sources (faculty pages, directories, Google searches) but could not find verified email addresses. This institution may not publish faculty emails publicly. Try:\n1. A different institution\n2. Reaching out via department contact forms\n3. Using LinkedIn for connections`
      }, { status: 404 });
    }

    // Step 3: Enrich professional data with parallel lookups
    console.log("[analyze-resume] Step 3: Enriching professional data with parallel lookups...");
    
    const recipientType = detectRecipientType({
      title: professionalInfo.title,
      research: `${professionalInfo.research || ''} ${body.targetGroup || ''}`.trim(),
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
    
    // Run multiple enrichment tasks in parallel for speed
    const [scholarInfo, profileContext] = await Promise.all([
      // 1. Fetch Google Scholar data if academic
      (async () => {
        if (isAcademic) {
          console.log("[analyze-resume] Fetching Google Scholar profile...");
          const affiliationMatch = professionalInfo.title.match(/(?:at|,)\s+([A-Z][a-zA-Z\s&]+(?:University|Institute|College|Lab))/);
          const affiliation = affiliationMatch ? affiliationMatch[1].trim() : undefined;
          
          const scholarProfile = await searchGoogleScholar({
            name: professionalInfo.name,
            affiliation: affiliation
          });
          
          if (scholarProfile && scholarProfile.recentPublications.length > 0) {
            console.log(`[analyze-resume] ✅ Found ${scholarProfile.recentPublications.length} publications`);
            return formatScholarInfoForEmail(scholarProfile);
          }
        }
        return '';
      })(),
      
      // 2. Fetch profile page content for additional context
      (async () => {
        if (professionalInfo.url) {
          const context = await fetchProfileContext(professionalInfo.url, professionalInfo.name);
          return context || '';
        }
        return '';
      })()
    ]);
    
    console.log("[analyze-resume] ✅ Data enrichment complete");
    console.log("[analyze-resume] - Scholar data:", scholarInfo ? 'Yes' : 'No');
    console.log("[analyze-resume] - Profile context:", profileContext ? `Yes (${profileContext.length} chars)` : 'No');
    
    // Step 4: Generate personalized email based on USER INPUT
    console.log("[analyze-resume] Step 4: Generating personalized email");
    
    const templateGuidance = generateTemplateGuidance(recipientType);
    
    console.log("[analyze-resume] Detected recipient type:", recipientType);
    console.log("[analyze-resume] Target group:", body.targetGroup || "Not specified");
    console.log("[analyze-resume] Email purpose:", body.emailPurpose || "Not specified");
    
    // Build the email generation prompt with user input priority
    const hasUserInput = body.targetGroup || body.emailPurpose;
    
    const recipientDescriptor = professionalInfo.research || professionalInfo.title || (body.targetGroup ?? "their recent work");
    const targetGroupSection = body.targetGroup ? `
**USER'S TARGET AUDIENCE (highest priority):**
${body.targetGroup}
` : '';
    const emailPurposeSection = body.emailPurpose ? `
**USER'S EMAIL PURPOSE:**
${body.emailPurpose}
` : '';
    const userGuidanceSection = hasUserInput ? `
${targetGroupSection}${emailPurposeSection}
IMPORTANT: Follow the user's requested audience and purpose before relying on the template guidance.
` : '';

    const emailPrompt = `You are writing a professional outreach email.

RECIPIENT: ${professionalInfo.name} (${professionalInfo.title})
Primary focus of their work: ${recipientDescriptor}
${userGuidanceSection}
${scholarInfo || profileContext ? `
**RECIPIENT PROFILE DETAILS:**
${scholarInfo ? `\n${scholarInfo}\n` : ''}
${profileContext ? `\nProfile context: ${profileContext}\n` : ''}

✅ CRITICAL: Reference at least ONE concrete detail from above (publication, project, deal, initiative, or responsibility) to prove you've done real research. Be specific - use actual names of projects/papers/deals, not generic descriptions.
` : `
**WORK CONTEXT FROM SEARCH RESULTS:**
Based on their profile: ${recipientDescriptor}

Highlight specific facets of their work (projects, deals, initiatives, responsibilities). Make connections to their actual work, not generic praise.
`}

${templateGuidance}

Based on this resume, create a HIGHLY PERSONALIZED email that:

1. **Length:** 110-150 words total (2 tight paragraphs, 5-6 sentences)
2. **Subject line:** Specific to the recipient's actual role/work
3. **Structure:**
   - Paragraph 1: Introduce yourself + cite a concrete detail about their work (from search results)
     * Show genuine understanding of what they do day-to-day
   ${body.emailPurpose ? `- Paragraph 2: Tie the ask to ${body.emailPurpose} while aligning your experience` : '- Paragraph 2: Connect your relevant experience + make a clear, low-pressure ask'}
4. **Tone:** Warm, professional, human — NOT corporate, NOT robotic
5. **Specificity:** Reference tangible aspects of their work (projects, sectors, impact) — no generic compliments
6. **Audience Fit:** ${body.targetGroup ? `Tailor the voice/content to resonate with ${body.targetGroup}. Reinforce why you fit their world.` : 'Frame the message around what matters to their role and organization.'}
7. **Call-to-action:** Suggest a brief conversation or quick chat (low pressure)

The email MUST:
- ${body.emailPurpose ? `Achieve this goal: ${body.emailPurpose}` : 'Show genuine interest with specific connections'}
- Be concise (professionals need to actually READ it)
- Make authentic connections between their SPECIFIC work and your background
- Be written in first person with natural, confident language
- Reference ${professionalInfo.name}'s concrete work (projects, clients, research, initiatives) rather than only titles
- Demonstrate you've actually read about their work, not just their title
- Be ready to send (complete and polished)

EXAMPLES OF GOOD VS BAD:
❌ BAD: "I'm interested in your machine learning research"
✅ GOOD: "Your work leading JPMorgan's real-time risk models caught my attention"

❌ BAD: "I'd like to learn about your work in finance"
✅ GOOD: "Your recent credit hedging strategy for the infrastructure portfolio was especially compelling"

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
