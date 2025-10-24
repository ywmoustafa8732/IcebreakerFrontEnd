import pdfParse from "pdf-parse";

import { parseResume, generateEmailDraft } from "@/lib/openai-client";

type ExtractResumeOptions = {
  fileUrl: string;
  fileName?: string;
};

async function fetchFileBuffer(url: string): Promise<Buffer> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Failed to download resume: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function extractTextFromPdf(buffer: Buffer) {
  const data = await pdfParse(buffer);
  return data.text;
}

export async function extractResumeInsights(options: ExtractResumeOptions) {
  const buffer = await fetchFileBuffer(options.fileUrl);

  const text = await extractTextFromPdf(buffer);

  const candidate = await parseResume(text);

  let emailDraft: string | null = null;

  if (candidate?.name && candidate?.summary) {
    emailDraft = await generateEmailDraft({
      candidate: {
        name: candidate.name,
        expertise: candidate.summary,
        institution: (candidate as any).education?.[0]?.institution
      },
      program: { name: "Ice Breaker Outreach", focus: "Prospective academic collaboration" },
      sender: { name: "Ice Breaker Team", role: "Outreach Coordinator" },
      tone: "formal"
    });
  }

  return { candidate, emailDraft };
}

