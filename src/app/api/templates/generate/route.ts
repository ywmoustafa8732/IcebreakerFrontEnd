import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { adminDb, adminStorage } from "@/lib/firebase-admin";

type GenerateTemplateBody = {
  userId: string;
  storagePath?: string;
  fileUrl?: string;
};

const PROMPT_TEMPLATE =
  "You are Ice Breaker AI. Read the following resume text and generate a short, polite outreach email to a professor for potential research collaboration. Resume text: {{resumeText}}.";

async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  // Dynamic import to handle pdf-parse in Next.js environment
  const { PDFParse } = await import("pdf-parse");
  // Convert Buffer to Uint8Array
  const uint8Array = new Uint8Array(buffer);
  const parser = new PDFParse({ data: uint8Array });
  const result = await parser.getText();
  if (!result.text) {
    throw new Error("No text extracted from PDF");
  }
  return result.text;
}

async function generateEmailTemplate(resumeText: string) {
  const apiKey = process.env.CLAUDE_API_KEY;
  if (!apiKey) {
    throw new Error("CLAUDE_API_KEY not configured");
  }

  const anthropic = new Anthropic({ apiKey });
  
  console.log("[generate-template] Generating template with Claude");

  const prompt = PROMPT_TEMPLATE.replace("{{resumeText}}", resumeText);

  const completion = await anthropic.messages.create({
    model: "claude-3-sonnet-20240229",
    max_tokens: 800,
    temperature: 0.3,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: prompt
          }
        ]
      }
    ]
  });

  const textBlock = completion.content?.find((block) => block.type === "text");
  const text = textBlock && textBlock.type === "text" ? textBlock.text : "";

  if (!text) {
    throw new Error("Claude response was empty");
  }

  const [subjectLine, ...bodyLines] = text.split("\n").filter(Boolean);

  const subjectMatch = subjectLine?.match(/Subject:?\s*(.*)/i);
  const subject = subjectMatch?.[1] ?? subjectLine ?? "Outreach to Professor";
  const body = bodyLines.join("\n").trim();

  const summary = body.split("\n").slice(0, 2).join(" ");

  return { subject, body, summary };
}

async function saveTemplateToFirestore({ userId, subject, body, summary }: {
  userId: string;
  subject: string;
  body: string;
  summary: string;
}) {
  if (!adminDb) {
    console.log("⚠️  Firestore not available. Skipping save to database.");
    return {
      userId,
      subject,
      body,
      summary,
      timestamp: new Date()
    };
  }

  console.log(`[generate-template] Writing template for user ${userId}`);

  const doc = {
    userId,
    subject,
    body,
    summary,
    timestamp: new Date()
  };

  await adminDb.collection("emailTemplates").add(doc);

  return doc;
}

async function fetchResumeBuffer(storagePath?: string, fileUrl?: string): Promise<Buffer> {
  if (fileUrl) {
    console.log(`[generate-template] Fetching resume from URL`);
    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error(`Failed to download resume from URL: ${response.status}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  if (storagePath) {
    if (!adminStorage) {
      throw new Error("Firebase Storage not configured");
    }
    console.log(`[generate-template] Downloading resume from storage path ${storagePath}`);
    const bucket = adminStorage.bucket();
    const file = bucket.file(storagePath);

    const [exists] = await file.exists();
    if (!exists) {
      throw new Error(`Storage file does not exist at ${storagePath}`);
    }

    const [contents] = await file.download();
    return contents;
  }

  throw new Error("No file source provided");
}

export async function POST(request: Request) {
  const body = (await request.json()) as GenerateTemplateBody;

  if (!body?.userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  if (!body.storagePath && !body.fileUrl) {
    return NextResponse.json({ error: "Provide storagePath or fileUrl" }, { status: 400 });
  }

  try {
    console.log(`[generate-template] Processing resume for user ${body.userId}`);
    
    const buffer = await fetchResumeBuffer(body.storagePath, body.fileUrl);
    const text = await extractTextFromPdf(buffer);
    const template = await generateEmailTemplate(text);
    const saved = await saveTemplateToFirestore({ userId: body.userId, ...template });

    return NextResponse.json({ success: true, template: saved });
  } catch (error) {
    console.error("[generate-template] Failed to generate template", error);
    return NextResponse.json({ 
      error: "Failed to generate template", 
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}

