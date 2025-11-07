/**
 * SerpAPI Client for Deep Professional Search
 * 
 * Provides comprehensive search across:
 * - Google Search (deep web results)
 * - LinkedIn profiles
 * - University faculty pages
 * - Company/Bank websites
 * - Professional directories
 * 
 * Much more powerful than basic Google Custom Search
 */

const SERPAPI_KEY = process.env.SERPAPI_KEY || process.env.SERP_API_KEY;
const SERPAPI_BASE_URL = "https://serpapi.com/search";

export interface SerpAPISearchParams {
  query: string;
  searchType?: 'google' | 'linkedin' | 'google_scholar';
  location?: string;
  num?: number; // Number of results
  start?: number; // Pagination
}

export interface SerpAPIResult {
  title: string;
  link: string;
  snippet: string;
  position?: number;
  displayed_link?: string;
}

export interface SerpAPIResponse {
  organic_results?: SerpAPIResult[];
  related_searches?: Array<{ query: string }>;
  people_also_ask?: Array<{ question: string; answer: string }>;
  knowledge_graph?: {
    title?: string;
    description?: string;
    source?: { name: string; link: string };
    people_also_search_for?: Array<{ name: string; link: string }>;
  };
}

/**
 * Performs a deep Google search using SerpAPI
 */
export async function searchWithSerpAPI(params: SerpAPISearchParams): Promise<SerpAPIResponse> {
  if (!SERPAPI_KEY) {
    throw new Error("SERPAPI_KEY is not configured. Please set it in environment variables.");
  }

  const url = new URL(SERPAPI_BASE_URL);
  url.searchParams.set("api_key", SERPAPI_KEY);
  url.searchParams.set("q", params.query);
  url.searchParams.set("engine", params.searchType || "google");
  url.searchParams.set("num", String(params.num || 10));
  
  if (params.start) {
    url.searchParams.set("start", String(params.start));
  }
  
  if (params.location) {
    url.searchParams.set("location", params.location);
  }

  console.log("[SerpAPI] Searching:", params.query);

  const response = await fetch(url.toString());

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[SerpAPI] Search failed:", response.status, errorText);
    
    // Check for quota exhaustion
    try {
      const errorData = JSON.parse(errorText);
      if (errorData.error && errorData.error.includes("run out of searches")) {
        throw new Error("SerpAPI quota exhausted. Please add more credits to your SerpAPI account or use an alternative search method.");
      }
    } catch {
      // Not JSON or different error format
    }
    
    throw new Error(`SerpAPI search failed: ${response.status}`);
  }

  const data = await response.json();
  
  // Check for quota errors in response body
  if (data.error) {
    if (data.error.includes("run out of searches") || data.error.includes("quota")) {
      throw new Error("SerpAPI quota exhausted. Please add more credits to your SerpAPI account or use an alternative search method.");
    }
    throw new Error(`SerpAPI error: ${data.error}`);
  }
  
  console.log("[SerpAPI] Found", data.organic_results?.length || 0, "results");

  return data;
}

/**
 * Searches for a professional across multiple platforms
 * Returns comprehensive results from LinkedIn, company sites, university pages, etc.
 */
export async function searchProfessional(params: {
  name?: string;
  title?: string;
  company?: string;
  targetGroup?: string;
  researchInterests?: string;
}): Promise<SerpAPIResult[]> {
  const { name, title, company, targetGroup, researchInterests } = params;

  let queries: string[] = [];

  if (name && company) {
    // Specific person at specific company
    queries = [
      `"${name}" ${company} email contact`,
      `"${name}" ${company} LinkedIn profile`,
      `"${name}" ${company} about team`,
      `${name} ${company} director profile`
    ];
  } else if (targetGroup) {
    // General search for professionals in target group
    const contextHints = [researchInterests, company, title].filter(Boolean).join(" ");
    queries = [
      `${targetGroup} email contact`,
      `${targetGroup} LinkedIn profiles`,
      `${targetGroup} contact directory`,
      `${targetGroup} team members`,
      `${targetGroup} professional contact`
    ];

    if (contextHints) {
      queries.push(
        `${targetGroup} ${contextHints} email`,
        `${targetGroup} ${contextHints} outreach`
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

  const allResults: SerpAPIResult[] = [];

  // Execute searches in parallel
  const searchPromises = queries.map(async (query, index) => {
    try {
      // Stagger requests slightly to avoid rate limiting
      if (index > 0) {
        await new Promise(resolve => setTimeout(resolve, 100 * index));
      }
      
      const results = await searchWithSerpAPI({ query, num: 10 });
      return results.organic_results || [];
    } catch (error) {
      // If quota exhausted, propagate the error instead of silently returning empty
      if (error instanceof Error && error.message.includes('quota exhausted')) {
        throw error;
      }
      console.error(`[SerpAPI] Failed to search "${query}":`, error);
      return [];
    }
  });

  const resultsArrays = await Promise.all(searchPromises);
  
  // Flatten and deduplicate by link
  const seenLinks = new Set<string>();
  for (const results of resultsArrays) {
    for (const result of results) {
      if (!seenLinks.has(result.link)) {
        seenLinks.add(result.link);
        allResults.push(result);
      }
    }
  }

  console.log("[SerpAPI] Total unique results:", allResults.length);
  
  return allResults;
}

/**
 * Deep search for email addresses
 * Searches through LinkedIn, company websites, faculty pages, etc.
 */
export async function searchForEmail(params: {
  name: string;
  company?: string;
  university?: string;
  title?: string;
}): Promise<SerpAPIResult[]> {
  const { name, company, university, title } = params;
  
  const organization = company || university || "";
  
  const emailQueries = [
    `"${name}" ${organization} email address`,
    `"${name}" ${organization} contact information`,
    `${name} ${organization} faculty page email`,
    `${name} ${organization} LinkedIn email`,
    `${name} ${organization} team directory contact`,
    `${name} ${organization} about page email`,
    `site:linkedin.com/in "${name}" ${organization}`,
    `site:${organization.toLowerCase().replace(/\s+/g, '')}.com "${name}" email`
  ];

  if (university) {
    emailQueries.push(
      `site:${university.toLowerCase().replace(/\s+/g, '')}.edu "${name}" email`,
      `"${name}" ${university} faculty directory`,
      `"${name}" ${university} research group contact`
    );
  }

  const allResults: SerpAPIResult[] = [];

  // Execute email searches
  for (let i = 0; i < emailQueries.length; i++) {
    try {
      // Stagger requests
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 150));
      }
      
      const results = await searchWithSerpAPI({ 
        query: emailQueries[i], 
        num: 5 
      });
      
      if (results.organic_results) {
        allResults.push(...results.organic_results);
      }
      
      // Stop early if we found promising results
      if (allResults.length >= 20) {
        console.log("[SerpAPI] Found sufficient email search results, stopping early");
        break;
      }
    } catch (error) {
      console.error(`[SerpAPI] Email search failed for "${emailQueries[i]}":`, error);
    }
  }

  console.log("[SerpAPI] Email search completed:", allResults.length, "results");
  
  return allResults;
}

/**
 * Searches specifically for banking/finance professionals
 */
export async function searchBankingProfessionals(params: {
  bank?: string;
  division?: string;
  location?: string;
  targetGroup: string;
}): Promise<SerpAPIResult[]> {
  const { bank, division, location, targetGroup } = params;
  
  const queries: string[] = [
    `${targetGroup} ${bank || ''} LinkedIn directory`,
    `${targetGroup} ${bank || ''} team members contact`,
    `${bank || ''} ${division || ''} ${location || ''} investment banking contacts`,
    `${targetGroup} email directory`,
    `site:linkedin.com/in ${targetGroup} ${bank || ''}`,
  ];

  if (bank) {
    const bankDomain = bank.toLowerCase().replace(/\s+/g, '');
    queries.push(
      `site:${bankDomain}.com team ${division || ''} directory`,
      `site:${bankDomain}.com about leadership ${division || ''}`
    );
  }

  const allResults: SerpAPIResult[] = [];

  for (let i = 0; i < queries.length; i++) {
    try {
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 150));
      }
      
      const results = await searchWithSerpAPI({ 
        query: queries[i], 
        num: 10 
      });
      
      if (results.organic_results) {
        allResults.push(...results.organic_results);
      }
    } catch (error) {
      console.error(`[SerpAPI] Banking search failed:`, error);
    }
  }

  return allResults;
}

/**
 * Check SerpAPI status and quota
 */
export async function checkSerpAPIStatus(): Promise<{ status: string; message: string }> {
  if (!SERPAPI_KEY) {
    return { status: "error", message: "SERPAPI_KEY not configured" };
  }

  try {
    // Make a minimal test search
    const url = new URL(SERPAPI_BASE_URL);
    url.searchParams.set("api_key", SERPAPI_KEY);
    url.searchParams.set("q", "test");
    url.searchParams.set("engine", "google");
    url.searchParams.set("num", "1");

    const response = await fetch(url.toString());
    
    if (response.ok) {
      return { status: "ok", message: "SerpAPI is configured and working" };
    } else {
      const error = await response.text();
      return { status: "error", message: `SerpAPI error: ${error}` };
    }
  } catch (error) {
    return { 
      status: "error", 
      message: `SerpAPI connection failed: ${error instanceof Error ? error.message : 'Unknown error'}` 
    };
  }
}

