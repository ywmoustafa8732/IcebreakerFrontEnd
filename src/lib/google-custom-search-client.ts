/**
 * Google Custom Search API Client
 * Fallback search method when SerpAPI quota is exhausted
 * 
 * Provides search capabilities using Google Custom Search API
 * Free tier: 100 queries per day
 */

const GOOGLE_CUSTOM_SEARCH_API_KEY = process.env.GOOGLE_CUSTOM_SEARCH_API_KEY;
const GOOGLE_CUSTOM_SEARCH_ENGINE_ID = process.env.GOOGLE_CUSTOM_SEARCH_ENGINE_ID;
const GOOGLE_CUSTOM_SEARCH_BASE_URL = "https://www.googleapis.com/customsearch/v1";

export interface GoogleSearchResult {
  title: string;
  link: string;
  snippet: string;
  displayed_link?: string;
}

export interface GoogleSearchResponse {
  items?: Array<{
    title: string;
    link: string;
    snippet: string;
    displayLink?: string;
  }>;
  searchInformation?: {
    totalResults?: string;
  };
}

/**
 * Performs a Google Custom Search
 */
export async function searchWithGoogleCustomSearch(params: {
  query: string;
  num?: number;
  start?: number;
}): Promise<GoogleSearchResponse> {
  if (!GOOGLE_CUSTOM_SEARCH_API_KEY || !GOOGLE_CUSTOM_SEARCH_ENGINE_ID) {
    throw new Error("Google Custom Search API not configured. Please set GOOGLE_CUSTOM_SEARCH_API_KEY and GOOGLE_CUSTOM_SEARCH_ENGINE_ID in environment variables.");
  }

  const url = new URL(GOOGLE_CUSTOM_SEARCH_BASE_URL);
  url.searchParams.set("key", GOOGLE_CUSTOM_SEARCH_API_KEY);
  url.searchParams.set("cx", GOOGLE_CUSTOM_SEARCH_ENGINE_ID);
  url.searchParams.set("q", params.query);
  url.searchParams.set("num", String(Math.min(params.num || 10, 10))); // Max 10 per request
  
  if (params.start) {
    url.searchParams.set("start", String(params.start));
  }

  console.log("[Google Custom Search] Searching:", params.query);

  const response = await fetch(url.toString());

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[Google Custom Search] Search failed:", response.status, errorText);
    
    try {
      const errorData = JSON.parse(errorText);
      if (errorData.error) {
        throw new Error(`Google Custom Search API error: ${errorData.error.message || errorData.error}`);
      }
    } catch {
      // Not JSON or different error format
    }
    
    throw new Error(`Google Custom Search API failed: ${response.status}`);
  }

  const data = await response.json() as GoogleSearchResponse;
  console.log("[Google Custom Search] Found", data.items?.length || 0, "results");

  return data;
}

/**
 * Searches for professionals using Google Custom Search
 * Similar interface to SerpAPI for easy fallback
 */
export async function searchProfessionalWithGoogle(params: {
  name?: string;
  title?: string;
  company?: string;
  targetGroup?: string;
  researchInterests?: string;
}): Promise<GoogleSearchResult[]> {
  const { name, title, company, targetGroup, researchInterests } = params;

  let queries: string[] = [];

  if (name) {
    const qualifierParts = [company, targetGroup, researchInterests, title]
      .filter(Boolean)
      .map((value) => (value || "").toString().replace(/"/g, ""));
    const qualifier = qualifierParts.join(" ").trim();

    queries = [
      `"${name}" ${qualifier}`.trim(),
      `"${name}" ${qualifier} LinkedIn`.trim(),
      `"${name}" ${qualifier} biography`.trim(),
      `"${name}" ${qualifier} profile`.trim(),
      `"${name}" ${qualifier} email`.trim(),
      `"${name}" ${qualifier} contact`.trim(),
      `"${name}" ${qualifier} team`.trim(),
      `site:linkedin.com/in "${name}"`,
      company ? `"${name}" "${company}" executive` : `"${name}" background`,
      company ? `"${name}" "${company}" email` : `"${name}" contact email`
    ].filter((query) => query.length > name.length + 2); // ensure query has more than just the name
  } else if (targetGroup) {
    // General search for professionals in target group
    const contextHints = [researchInterests, company, title].filter(Boolean).join(" ");
    queries = [
      `${targetGroup} email contact`,
      `${targetGroup} LinkedIn profiles`,
      `${targetGroup} contact directory`,
      `${targetGroup} team members`,
      `${targetGroup} outreach contact`
    ];

    if (contextHints) {
      queries.push(
        `${targetGroup} ${contextHints} email`,
        `${targetGroup} ${contextHints} professional contact`
      );
    }
  } else if (researchInterests) {
    // Academic search
    queries = [
      `${researchInterests} professor university faculty email`,
      `${researchInterests} researcher contact information`,
      `${researchInterests} academic faculty directory`,
      `${researchInterests} professor LinkedIn`
    ];
  } else {
    throw new Error("Must provide either name+company, targetGroup, or researchInterests");
  }

  const allResults: GoogleSearchResult[] = [];

  // Execute searches sequentially (Google Custom Search has rate limits)
  for (let i = 0; i < queries.length; i++) {
    try {
      // Stagger requests to avoid rate limiting
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 200 * i));
      }
      
      const results = await searchWithGoogleCustomSearch({ query: queries[i], num: 10 });
      
      if (results.items) {
        // Convert Google Custom Search format to our standard format
        const convertedResults: GoogleSearchResult[] = results.items.map(item => ({
          title: item.title,
          link: item.link,
          snippet: item.snippet,
          displayed_link: item.displayLink
        }));
        
        allResults.push(...convertedResults);
      }
      
      // Stop early if we have enough results
      if (allResults.length >= 20) {
        console.log("[Google Custom Search] Found sufficient results, stopping early");
        break;
      }
    } catch (error) {
      console.error(`[Google Custom Search] Failed to search "${queries[i]}":`, error);
      // Continue with next query
    }
  }

  // Deduplicate by link
  const seenLinks = new Set<string>();
  const uniqueResults: GoogleSearchResult[] = [];
  for (const result of allResults) {
    if (!seenLinks.has(result.link)) {
      seenLinks.add(result.link);
      uniqueResults.push(result);
    }
  }

  console.log("[Google Custom Search] Total unique results:", uniqueResults.length);
  
  return uniqueResults;
}

/**
 * Search for email addresses using Google Custom Search
 */
export async function searchForEmailWithGoogle(params: {
  name: string;
  company?: string;
  university?: string;
  title?: string;
  domain?: string;
}): Promise<GoogleSearchResult[]> {
  const { name, company, university, domain } = params;
  
  const organization =
    (typeof company === "string" && company.trim()) ||
    (typeof university === "string" && university.trim()) ||
    "";
  const organizationLower = organization.toLowerCase();
  const domainQuery = typeof domain === "string" ? domain.trim() : "";
  
  const emailQueries = [
    `"${name}" ${organization} email address`,
    `"${name}" ${organization} contact information`,
    `${name} ${organization} faculty page email`,
    `${name} ${organization} LinkedIn email`,
    `${name} ${organization} team directory contact`,
  ];

  if (university) {
    emailQueries.push(
      `site:${organizationLower.replace(/\s+/g, '')}.edu "${name}" email`,
      `"${name}" ${university} faculty directory`,
      `"${name}" ${university} research group contact`
    );
  }

  if (domainQuery) {
    const sanitizedDomain = domainQuery.replace(/^https?:\/\//, "");
    emailQueries.push(
      `"${name}" "${sanitizedDomain}" email`,
      `site:${sanitizedDomain} "${name}" contact`,
      `"${name}" "${sanitizedDomain}" "${organization}" email`
    );
  }

  const allResults: GoogleSearchResult[] = [];

  // Execute email searches sequentially
  for (let i = 0; i < emailQueries.length; i++) {
    try {
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      const results = await searchWithGoogleCustomSearch({ 
        query: emailQueries[i], 
        num: 5 
      });
      
      if (results.items) {
        const convertedResults: GoogleSearchResult[] = results.items.map(item => ({
          title: item.title,
          link: item.link,
          snippet: item.snippet,
          displayed_link: item.displayLink
        }));
        
        allResults.push(...convertedResults);
      }
      
      // Stop early if we found promising results
      if (allResults.length >= 15) {
        console.log("[Google Custom Search] Found sufficient email search results, stopping early");
        break;
      }
    } catch (error) {
      console.error(`[Google Custom Search] Email search failed for "${emailQueries[i]}":`, error);
    }
  }

  console.log("[Google Custom Search] Email search completed:", allResults.length, "results");
  
  return allResults;
}

/**
 * Check Google Custom Search API status
 */
export async function checkGoogleCustomSearchStatus(): Promise<{ status: string; message: string }> {
  if (!GOOGLE_CUSTOM_SEARCH_API_KEY || !GOOGLE_CUSTOM_SEARCH_ENGINE_ID) {
    return { status: "error", message: "Google Custom Search API not configured" };
  }

  try {
    const results = await searchWithGoogleCustomSearch({ query: "test", num: 1 });
    return { status: "ok", message: "Google Custom Search API is configured and working" };
  } catch (error) {
    return { 
      status: "error", 
      message: `Google Custom Search API error: ${error instanceof Error ? error.message : 'Unknown error'}` 
    };
  }
}

