/**
 * Google Scholar API Client
 * Fetches research publications and information about professors/researchers
 */

const GOOGLE_SCHOLAR_API_KEY = process.env.GOOGLE_SCHOLAR_API_KEY;
const SERPAPI_KEY = process.env.SERPAPI_KEY || process.env.SERP_API_KEY;

type ScholarPublication = {
  title: string;
  authors?: string;
  year?: string;
  cited_by?: number;
  link?: string;
  snippet?: string;
};

type ScholarProfile = {
  name: string;
  affiliation?: string;
  totalCitations?: number;
  recentPublications: ScholarPublication[];
  researchInterests?: string[];
};

/**
 * Search Google Scholar for a researcher's profile and publications
 */
export async function searchGoogleScholar(options: {
  name: string;
  affiliation?: string;
}): Promise<ScholarProfile | null> {
  if (!SERPAPI_KEY) {
    console.warn("[Scholar] SerpAPI key not configured");
    return null;
  }

  try {
    console.log(`[Scholar] Searching for: ${options.name} ${options.affiliation || ''}`);

    // Search for the author's profile
    const searchQuery = `${options.name}${options.affiliation ? ` ${options.affiliation}` : ''}`;
    const url = new URL('https://serpapi.com/search');
    url.searchParams.append('engine', 'google_scholar_profiles');
    url.searchParams.append('mauthors', searchQuery);
    url.searchParams.append('api_key', SERPAPI_KEY);

    const profileResponse = await fetch(url.toString());
    
    if (!profileResponse.ok) {
      console.error(`[Scholar] Profile search failed: ${profileResponse.status}`);
      return null;
    }

    const profileData = await profileResponse.json();
    
    if (!profileData.profiles || profileData.profiles.length === 0) {
      console.log(`[Scholar] No profile found for ${options.name}`);
      return null;
    }

    // Get the first matching profile
    const profile = profileData.profiles[0];
    console.log(`[Scholar] Found profile: ${profile.name} at ${profile.affiliations || 'Unknown'}`);

    // Fetch author's publications
    if (profile.author_id) {
      const pubUrl = new URL('https://serpapi.com/search');
      pubUrl.searchParams.append('engine', 'google_scholar_author');
      pubUrl.searchParams.append('author_id', profile.author_id);
      pubUrl.searchParams.append('api_key', SERPAPI_KEY);
      pubUrl.searchParams.append('num', '5'); // Get top 5 publications

      const pubResponse = await fetch(pubUrl.toString());
      
      if (pubResponse.ok) {
        const pubData = await pubResponse.json();
        
        const publications: ScholarPublication[] = (pubData.articles || []).map((article: any) => ({
          title: article.title,
          authors: article.authors,
          year: article.year,
          cited_by: article.cited_by?.value,
          link: article.link,
          snippet: article.snippet
        }));

        console.log(`[Scholar] Found ${publications.length} publications`);

        return {
          name: profile.name,
          affiliation: profile.affiliations,
          totalCitations: profile.cited_by?.value,
          recentPublications: publications,
          researchInterests: profile.interests || []
        };
      }
    }

    // Return profile without publications if fetch failed
    return {
      name: profile.name,
      affiliation: profile.affiliations,
      totalCitations: profile.cited_by?.value,
      recentPublications: [],
      researchInterests: profile.interests || []
    };

  } catch (error) {
    console.error("[Scholar] Search error:", error);
    return null;
  }
}

/**
 * Format scholar profile for email generation
 */
export function formatScholarInfoForEmail(profile: ScholarProfile): string {
  const parts: string[] = [];

  if (profile.affiliation) {
    parts.push(`Affiliation: ${profile.affiliation}`);
  }

  if (profile.totalCitations) {
    parts.push(`Total Citations: ${profile.totalCitations.toLocaleString()}`);
  }

  if (profile.researchInterests && profile.researchInterests.length > 0) {
    parts.push(`Research Interests: ${profile.researchInterests.slice(0, 3).join(', ')}`);
  }

  if (profile.recentPublications && profile.recentPublications.length > 0) {
    parts.push('\nRecent Notable Publications:');
    profile.recentPublications.slice(0, 3).forEach((pub, idx) => {
      parts.push(`${idx + 1}. "${pub.title}" ${pub.year ? `(${pub.year})` : ''}${pub.cited_by ? ` - ${pub.cited_by} citations` : ''}`);
    });
  }

  return parts.join('\n');
}

