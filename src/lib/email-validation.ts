import dns from 'dns';
import { promisify } from 'util';

const resolveMx = promisify(dns.resolveMx);

/**
 * Validates an email address by checking:
 * 1. Basic format (contains @ and valid structure)
 * 2. MX records exist for the domain (domain can receive email)
 * 
 * @param email - Email address to validate
 * @returns Promise<{ valid: boolean; reason?: string; mxRecords?: string[] }>
 */
export async function validateEmailWithMx(email: string): Promise<{
  valid: boolean;
  reason?: string;
  mxRecords?: string[];
}> {
  // Basic format validation
  if (!email || typeof email !== 'string') {
    return { valid: false, reason: 'Email is required' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, reason: 'Invalid email format' };
  }

  // Extract domain from email
  const domain = email.split('@')[1];
  if (!domain) {
    return { valid: false, reason: 'Invalid email format - no domain found' };
  }

  try {
    // Check MX records for the domain
    const mxRecords = await resolveMx(domain);
    
    if (!mxRecords || mxRecords.length === 0) {
      return {
        valid: false,
        reason: `No MX records found for domain: ${domain}`,
        mxRecords: []
      };
    }

    // Sort by priority (lower number = higher priority)
    const sortedMx = mxRecords
      .sort((a, b) => a.priority - b.priority)
      .map(record => record.exchange);

    return {
      valid: true,
      mxRecords: sortedMx
    };
  } catch (error: any) {
    // DNS resolution failed
    if (error.code === 'ENOTFOUND' || error.code === 'ENODATA') {
      return {
        valid: false,
        reason: `Domain not found or has no MX records: ${domain}`,
        mxRecords: []
      };
    }

    // Other DNS errors
    return {
      valid: false,
      reason: `DNS lookup failed: ${error.message}`,
      mxRecords: []
    };
  }
}

/**
 * Quick validation - just checks if email format is valid
 * Does not perform DNS lookup (faster, but less thorough)
 */
export function validateEmailFormat(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Batch validate multiple emails with MX records
 * Returns results for each email
 */
export async function validateEmailsWithMx(
  emails: string[]
): Promise<Map<string, { valid: boolean; reason?: string; mxRecords?: string[] }>> {
  const results = new Map();
  
  // Validate all emails in parallel
  const promises = emails.map(async (email) => {
    const result = await validateEmailWithMx(email);
    results.set(email, result);
  });

  await Promise.all(promises);
  return results;
}


