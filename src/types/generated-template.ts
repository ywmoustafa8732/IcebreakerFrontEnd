export type GeneratedTemplate = {
  id: string;
  userId: string;
  runName?: string;
  candidateName?: string;
  candidateEmail?: string;
  subject: string;
  body: string;
  summary: string;
  professorName?: string;
  professorTitle?: string;
  professorResearch?: string;
  professorEmail?: string;
  professorUrl?: string;
  timestamp: string;
  status?: string;
  campaign?: string; // Folder/campaign name for organization
};

