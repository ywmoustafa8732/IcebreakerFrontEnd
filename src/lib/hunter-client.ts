/**
 * Hunter.io API Client
 * https://hunter.io/api-documentation/v2#email-finder
 */

const HUNTER_API_KEY = process.env.HUNTER_API_KEY;
const HUNTER_BASE_URL = "https://api.hunter.io/v2";

type HunterEmailFinderResponse = {
  data: {
    first_name: string;
    last_name: string;
    email: string;
    score: number;
    domain: string;
    accept_all: boolean;
    position?: string;
    company?: string;
    sources?: Array<{
      domain: string;
      uri: string;
      extracted_on: string;
      last_seen_on: string;
      still_on_page: boolean;
    }>;
    verification?: {
      date: string;
      status: "valid" | "invalid" | "accept_all" | "webmail" | "disposable" | "unknown";
    };
  };
  meta: {
    params: {
      first_name: string;
      last_name: string;
      domain: string;
    };
  };
};

type HunterEmailVerifierResponse = {
  data: {
    status: "valid" | "invalid" | "accept_all" | "webmail" | "disposable" | "unknown";
    score: number;
    email: string;
    regexp: boolean;
    gibberish: boolean;
    disposable: boolean;
    webmail: boolean;
    mx_records: boolean;
    smtp_server: boolean;
    smtp_check: boolean;
    accept_all: boolean;
    block: boolean;
    sources?: Array<{
      domain: string;
      uri: string;
      extracted_on: string;
      last_seen_on: string;
      still_on_page: boolean;
    }>;
  };
  meta: {
    params: {
      email: string;
    };
  };
};

/**
 * Extract domain from title or URL
 * PRIORITY: Company name in title > Explicit domain in title > URL domain
 */
function extractDomain(title: string, url?: string): string | null {
  const lowerTitle = title.toLowerCase();
  
  // Common company domains (HIGHEST PRIORITY - check title for company names)
  const domainMap: Record<string, string> = {
    "goldman sachs": "gs.com",
    "morgan stanley": "morganstanley.com",
    "jp morgan": "jpmorgan.com",
    "jpmorgan": "jpmorgan.com",
    "bank of america": "bofa.com",
    "citigroup": "citi.com",
    "citi": "citi.com",
    "wells fargo": "wellsfargo.com",
    "barclays": "barclays.com",
    "credit suisse": "credit-suisse.com",
    "ubs": "ubs.com",
    "deutsche bank": "db.com",
    "hsbc": "hsbc.com",
    "google": "google.com",
    "microsoft": "microsoft.com",
    "amazon": "amazon.com",
    "meta": "meta.com",
    "facebook": "fb.com",
    "apple": "apple.com",
    "netflix": "netflix.com",
    "tesla": "tesla.com",
    "uber": "uber.com",
    "airbnb": "airbnb.com",
    "stripe": "stripe.com",
    "salesforce": "salesforce.com",
    "oracle": "oracle.com",
    "ibm": "ibm.com",
    "intel": "intel.com",
    "nvidia": "nvidia.com",
    "amd": "amd.com",
  };
  
  // PRIORITY 1: Check for known company names in title
  for (const [company, domain] of Object.entries(domainMap)) {
    if (lowerTitle.includes(company)) {
      console.log(`[Hunter] Matched company "${company}" → domain: ${domain}`);
      return domain;
    }
  }

  // PRIORITY 2: Try to extract explicit domain from title (e.g., "Professor at stanford.edu")
  const domainMatch = title.match(/(?:@|at\s+)([a-z0-9.-]+\.[a-z]{2,})/i);
  if (domainMatch) {
    const domain = domainMatch[1].toLowerCase();
    // Skip common non-company domains
    if (!domain.includes("linkedin.com") && !domain.includes("twitter.com")) {
      console.log(`[Hunter] Found explicit domain in title: ${domain}`);
      return domain;
    }
  }

  // PRIORITY 3: Extract university domain (e.g., "Stanford University" -> "stanford.edu")
  const universityMatch = title.match(/([a-z]+)\s+university/i);
  if (universityMatch) {
    const domain = `${universityMatch[1].toLowerCase()}.edu`;
    console.log(`[Hunter] Extracted university domain: ${domain}`);
    return domain;
  }

  // PRIORITY 4: Try to extract from URL (LOWEST PRIORITY - only if nothing else works)
  if (url) {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname.replace(/^www\./, "");
      // Skip social media and job sites
      const skipDomains = ["linkedin.com", "twitter.com", "facebook.com", "indeed.com", "glassdoor.com"];
      if (!skipDomains.some(skip => hostname.includes(skip))) {
        console.log(`[Hunter] Using domain from URL: ${hostname}`);
        return hostname;
      }
    } catch {
      // Invalid URL, skip
    }
  }

  console.log(`[Hunter] Could not extract domain from: ${title}`);
  return null;
}

/**
 * Parse full name into first and last name
 */
function parseName(fullName: string): { firstName: string; lastName: string } {
  // Remove titles and prefixes
  const cleanName = fullName
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s+/i, "")
    .trim();

  const parts = cleanName.split(/\s+/);
  
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: "" };
  }
  
  if (parts.length === 2) {
    return { firstName: parts[0], lastName: parts[1] };
  }
  
  // For names with 3+ parts, take first as firstName and last as lastName
  return {
    firstName: parts[0],
    lastName: parts[parts.length - 1],
  };
}

/**
 * Find email address using Hunter.io Email Finder API
 */
export async function findEmailWithHunter(options: {
  name: string;
  title: string;
  url?: string;
}): Promise<string | null> {
  if (!HUNTER_API_KEY) {
    console.warn("[Hunter] API key not configured");
    return null;
  }

  try {
    const { firstName, lastName } = parseName(options.name);
    const domain = extractDomain(options.title, options.url);

    if (!domain) {
      console.log(`[Hunter] Could not extract domain from title: ${options.title}`);
      return null;
    }

    console.log(`[Hunter] Finding email for: ${firstName} ${lastName} at ${domain}`);

    const url = new URL(`${HUNTER_BASE_URL}/email-finder`);
    url.searchParams.append("domain", domain);
    url.searchParams.append("first_name", firstName);
    url.searchParams.append("last_name", lastName);
    url.searchParams.append("api_key", HUNTER_API_KEY);

    const response = await fetch(url.toString());

    if (!response.ok) {
      const error = await response.text();
      console.error(`[Hunter] Email Finder API error (${response.status}):`, error);
      return null;
    }

    const data = (await response.json()) as HunterEmailFinderResponse;

    if (data.data && data.data.email) {
      console.log(`[Hunter] ✅ Found email: ${data.data.email} (score: ${data.data.score})`);
      
      // Only return high-confidence emails (score >= 70)
      if (data.data.score >= 70) {
        return data.data.email;
      } else {
        console.log(`[Hunter] ⚠️ Email score too low (${data.data.score}), skipping`);
        return null;
      }
    }

    console.log("[Hunter] ❌ No email found");
    return null;
  } catch (error) {
    console.error("[Hunter] Email Finder error:", error);
    return null;
  }
}

/**
 * Verify email address using Hunter.io Email Verifier API
 */
export async function verifyEmailWithHunter(email: string): Promise<{
  isValid: boolean;
  score: number;
  status: string;
}> {
  if (!HUNTER_API_KEY) {
    console.warn("[Hunter] API key not configured");
    return { isValid: false, score: 0, status: "unknown" };
  }

  try {
    console.log(`[Hunter] Verifying email: ${email}`);

    const url = new URL(`${HUNTER_BASE_URL}/email-verifier`);
    url.searchParams.append("email", email);
    url.searchParams.append("api_key", HUNTER_API_KEY);

    const response = await fetch(url.toString());

    if (!response.ok) {
      const error = await response.text();
      console.error(`[Hunter] Email Verifier API error (${response.status}):`, error);
      return { isValid: false, score: 0, status: "unknown" };
    }

    const data = (await response.json()) as HunterEmailVerifierResponse;

    const isValid = data.data.status === "valid" && data.data.score >= 70;
    
    console.log(
      `[Hunter] Email verification: ${data.data.status} (score: ${data.data.score})`
    );

    if (isValid) {
      console.log(`[Hunter] ✅ Email verified: ${email}`);
    } else {
      console.log(`[Hunter] ❌ Email not valid: ${email} (${data.data.status})`);
    }

    return {
      isValid,
      score: data.data.score,
      status: data.data.status,
    };
  } catch (error) {
    console.error("[Hunter] Email Verifier error:", error);
    return { isValid: false, score: 0, status: "unknown" };
  }
}

