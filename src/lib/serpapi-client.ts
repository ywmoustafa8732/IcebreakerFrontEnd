/* UNUSED CODE - This file is not currently used in the application
 * Date: 2024-12-19
 * 
 * To re-enable, check git history for the original content
 */

// Stub exports to prevent TypeScript errors
export interface SerpAPISearchParams {
  query: string;
  searchType?: 'google' | 'linkedin' | 'google_scholar';
  location?: string;
  num?: number;
  start?: number;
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
}

export async function searchWithSerpAPI() {
  throw new Error("This function is not currently used. Check git history to restore.");
}

export async function searchProfessional(): Promise<SerpAPIResult[]> {
  throw new Error("This function is not currently used. Check git history to restore.");
}

export async function searchForEmail(): Promise<SerpAPIResult[]> {
  throw new Error("This function is not currently used. Check git history to restore.");
}

export async function searchBankingProfessionals(): Promise<SerpAPIResult[]> {
  throw new Error("This function is not currently used. Check git history to restore.");
}

export async function checkSerpAPIStatus() {
  return { status: "disabled", message: "This feature is not currently used." };
}
