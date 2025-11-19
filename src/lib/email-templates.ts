/* UNUSED CODE - This file is not currently used in the application
 * Date: 2024-12-19
 * 
 * To re-enable, check git history for the original content
 */

// Stub exports to prevent TypeScript errors
export type RecipientType = 
  | 'academic_outreach'
  | 'finance_outreach'
  | 'tech_outreach'
  | 'investor_outreach'
  | 'corporate_outreach'
  | 'nonprofit_outreach'
  | 'biotech_outreach';

export interface EmailTemplate {
  name: RecipientType;
  keywords: string[];
  description: string;
  template: string;
  placeholders: string[];
}

export const EMAIL_TEMPLATES: Record<RecipientType, EmailTemplate> = {} as any;

// Stub functions in case they're imported
export function detectRecipientType() {
  return 'academic_outreach' as RecipientType;
}

export function generateTemplateGuidance() {
  return '';
}
