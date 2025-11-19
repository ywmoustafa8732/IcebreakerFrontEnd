/* UNUSED CODE - This file is not currently used in the application
 * Date: 2024-12-19
 * 
 * To re-enable, check git history for the original content
 */

// Stub exports to prevent TypeScript errors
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

export async function searchWithGoogleCustomSearch() {
  throw new Error("This function is not currently used. Check git history to restore.");
}

export async function searchProfessionalWithGoogle() {
  throw new Error("This function is not currently used. Check git history to restore.");
}

export async function searchForEmailWithGoogle() {
  throw new Error("This function is not currently used. Check git history to restore.");
}

export async function checkGoogleCustomSearchStatus() {
  return { status: "disabled", message: "This feature is not currently used." };
}
