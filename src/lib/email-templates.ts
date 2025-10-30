/**
 * Email Templates for Different Recipient Types
 * 
 * Each template is designed to dynamically blend Google Search API recipient info
 * with parsed resume data, maintaining authenticity and brevity (≈110-150 words).
 */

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

export const EMAIL_TEMPLATES: Record<RecipientType, EmailTemplate> = {
  academic_outreach: {
    name: 'academic_outreach',
    keywords: ['professor', 'researcher', 'academic', 'faculty', 'phd', 'university', 'research', 'lab', 'postdoc', 'lecturer'],
    description: 'For professors, researchers, and academic faculty',
    template: `Dear Professor {last_name},

I'm {name}, a {major} student at {university}, and I've been genuinely inspired by your work on {topic_from_professor_data}. Your recent paper on {specific_research_focus} caught my attention because it connects closely with my project on {related_resume_experience_or_field}. I admire how your approach bridges theory and application, and I'd love to learn more about the methods behind your findings.

I've worked on {specific_project_or_skill} that strengthened my foundation in {relevant_area}, and I'm eager to apply those skills to support your research. If you have smaller analyses, literature reviews, or experimental tasks that need attention, I'd be thrilled to contribute. Would you have time for a brief conversation sometime this week?`,
    placeholders: ['last_name', 'name', 'major', 'university', 'topic_from_professor_data', 'specific_research_focus', 'related_resume_experience_or_field', 'specific_project_or_skill', 'relevant_area']
  },

  finance_outreach: {
    name: 'finance_outreach',
    keywords: ['bank', 'banker', 'investment', 'finance', 'private equity', 'PE', 'venture capital', 'VC', 'analyst', 'associate', 'goldman', 'morgan', 'credit suisse', 'jpmorgan', 'trading', 'portfolio'],
    description: 'For bankers, investment professionals, PE/VC analysts',
    template: `Dear {last_name},

I'm {name}, a {major} student at {university}, and I've been following your work at {firm}, especially your focus on {sector_or_deal_type}. The way you've executed transactions in {industry_or_company_example} stood out to me — it's a level of precision I hope to develop. I've built and analyzed {project_or_model} that mirrors the kind of strategic evaluation you apply in your deals.

Having led {finance_related_project_or_club} and honed my skills in {valuation_or_market_analysis}, I'm eager to learn from someone who's navigated high-stakes transactions like yours. I'd love to discuss how I could support your team or get your insight on breaking into the field. Would you be open to a short call this week?`,
    placeholders: ['last_name', 'name', 'major', 'university', 'firm', 'sector_or_deal_type', 'industry_or_company_example', 'project_or_model', 'finance_related_project_or_club', 'valuation_or_market_analysis']
  },

  tech_outreach: {
    name: 'tech_outreach',
    keywords: ['engineer', 'software', 'developer', 'engineering', 'tech', 'cto', 'technical', 'programmer', 'coding', 'startup', 'founder', 'product manager', 'architect', 'devops', 'frontend', 'backend'],
    description: 'For software engineers, founders, tech recruiters',
    template: `Hi {first_name},

I'm {name}, a {major} student at {university}, and I've been impressed by your work on {product_or_tech} at {company}. The way your team solved {specific_technical_challenge} resonated with me — it's similar to the problem I tackled in {resume_project}. I admire the focus on scalable, clean engineering solutions rather than quick fixes.

Through projects involving {tech_stack_or_tool}, I've developed a strong interest in {field_like_AI_or_backend}. I'd love to learn how your team approaches product design and technical trade-offs, and to see whether I might contribute to smaller dev tasks or open-source efforts. Would you be open to a quick chat sometime soon?`,
    placeholders: ['first_name', 'name', 'major', 'university', 'product_or_tech', 'company', 'specific_technical_challenge', 'resume_project', 'tech_stack_or_tool', 'field_like_AI_or_backend']
  },

  investor_outreach: {
    name: 'investor_outreach',
    keywords: ['investor', 'vc', 'venture', 'accelerator', 'fund', 'angel', 'partner', 'capital', 'investing', 'thesis', 'portfolio', 'startup'],
    description: 'For startup investors, accelerators, VCs',
    template: `Dear {first_name},

I'm {name}, a {major} student at {university}, and I've been fascinated by your investments in {portfolio_focus_or_sector}. Your thesis around {investment_theme_or_trend} aligns with how I've approached {related_resume_project_or_market}. I especially admire your eye for founders building at the intersection of {two_relevant_fields}.

Having worked on {startup_or_research_project}, I've gained hands-on experience in {growth_or_product_metric}, and I'm eager to learn how investors evaluate these opportunities at scale. I'd love to exchange ideas or assist with diligence or sourcing efforts if there's a fit. Would you have a few minutes to connect this week?`,
    placeholders: ['first_name', 'name', 'major', 'university', 'portfolio_focus_or_sector', 'investment_theme_or_trend', 'related_resume_project_or_market', 'two_relevant_fields', 'startup_or_research_project', 'growth_or_product_metric']
  },

  corporate_outreach: {
    name: 'corporate_outreach',
    keywords: ['executive', 'director', 'manager', 'operations', 'partnerships', 'product', 'strategy', 'corporate', 'vp', 'head of', 'chief', 'leader'],
    description: 'For corporate executives, partnerships, product ops',
    template: `Hi {first_name},

I'm {name}, a {major} student at {university}, and I've been really inspired by your work at {company} leading {division_or_initiative}. Your approach to scaling {specific_strategy_or_product} shows the kind of strategic clarity I hope to build. I've led {resume_project_or_team} where we solved {related_problem}, which taught me the value of clear systems thinking.

I'm particularly interested in how your team tackles {specific_challenge_from_professor_data}, and I'd love to contribute in any way — whether through research, analysis, or short-term projects. Would you be open to a quick conversation this week to exchange insights?`,
    placeholders: ['first_name', 'name', 'major', 'university', 'company', 'division_or_initiative', 'specific_strategy_or_product', 'resume_project_or_team', 'related_problem', 'specific_challenge_from_professor_data']
  },

  nonprofit_outreach: {
    name: 'nonprofit_outreach',
    keywords: ['nonprofit', 'ngo', 'foundation', 'policy', 'social', 'impact', 'charity', 'humanitarian', 'advocacy', 'community', 'public service'],
    description: 'For policy, nonprofit, NGO leaders',
    template: `Dear {first_name},

I'm {name}, a {major} student at {university}, and I was deeply moved by your organization's work on {cause_or_issue}. The impact you've created in {region_or_community} reminded me of my experience with {resume_initiative_or_project}, where I saw how small actions can lead to real change. I admire the empathy and sustainability in your approach.

My background in {relevant_field_or_skill} has strengthened my commitment to social impact, and I'd love to help advance your mission — whether through outreach, analysis, or volunteer support. Would you be open to a brief conversation about ways I could get involved?`,
    placeholders: ['first_name', 'name', 'major', 'university', 'cause_or_issue', 'region_or_community', 'resume_initiative_or_project', 'relevant_field_or_skill']
  },

  biotech_outreach: {
    name: 'biotech_outreach',
    keywords: ['medical', 'biotech', 'clinician', 'doctor', 'dr.', 'md', 'biology', 'pharmaceutical', 'clinical', 'healthcare', 'medicine', 'bioinformatics'],
    description: 'For medical, biotech researchers, clinicians',
    template: `Dear Dr. {last_name},

I'm {name}, a {major} student at {university}, and your research on {disease_or_field} really stood out to me. Your recent study on {specific_paper_or_method} fascinated me because it intersects with my work on {related_bio_project}. I admire your blend of clinical precision and computational insight.

I've worked on {experiment_or_modeling_task} that deepened my understanding of {relevant_topic}, and I'd be eager to assist with data processing, literature review, or modeling tasks supporting your lab's work. Would you have time for a quick call to discuss how I might help?`,
    placeholders: ['last_name', 'name', 'major', 'university', 'disease_or_field', 'specific_paper_or_method', 'related_bio_project', 'experiment_or_modeling_task', 'relevant_topic']
  }
};

/**
 * Detects the recipient type based on title, research, and other context
 */
export function detectRecipientType(recipientData: {
  title?: string;
  research?: string;
  name?: string;
  url?: string;
}): RecipientType {
  const searchText = `${recipientData.title || ''} ${recipientData.research || ''} ${recipientData.name || ''} ${recipientData.url || ''}`.toLowerCase();
  
  // Check each template's keywords
  for (const [type, template] of Object.entries(EMAIL_TEMPLATES)) {
    for (const keyword of template.keywords) {
      if (searchText.includes(keyword.toLowerCase())) {
        return type as RecipientType;
      }
    }
  }
  
  // Default to academic outreach if no match
  return 'academic_outreach';
}

/**
 * Gets the appropriate template based on recipient type
 */
export function getEmailTemplate(recipientType: RecipientType): EmailTemplate {
  return EMAIL_TEMPLATES[recipientType];
}

/**
 * Generates template guidance for Claude AI
 */
export function generateTemplateGuidance(recipientType: RecipientType): string {
  const template = EMAIL_TEMPLATES[recipientType];
  
  return `
**TEMPLATE TYPE: ${template.description}**

Use this structure as guidance (adapt naturally, don't copy verbatim):

${template.template}

**KEY REQUIREMENTS:**
- Keep email to 110-150 words (2 tight paragraphs, 5-6 sentences total)
- Tone: warm, professional, human — NOT corporate or robotic
- Make authentic connections between recipient's work and student's background
- Be specific: reference actual research/work/projects from both parties
- End with clear, low-pressure call to action (brief call/conversation this week)
- Natural transitions — if data is missing, gracefully omit rather than leaving placeholders
- Use first person ("I'm", "I've", "my")
- Show genuine interest, not generic template language
`;
}

/**
 * Gets all template types and their descriptions
 */
export function getAllTemplateTypes(): Array<{ type: RecipientType; description: string; keywords: string[] }> {
  return Object.values(EMAIL_TEMPLATES).map(t => ({
    type: t.name,
    description: t.description,
    keywords: t.keywords
  }));
}

