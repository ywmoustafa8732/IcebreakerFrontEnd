import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { adminStorage } from "@/lib/firebase-admin";

type ExtractTextBody = {
  userId: string;
  storagePath: string;
};

type ResumeInfo = {
  name?: string;
  email?: string;
  school?: string;
  graduationYear?: string;
};

async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  // Use the old pdf-parse API which works better with Next.js
  const pdfParse = (await import("pdf-parse")).default;
  const data = await pdfParse(buffer);
  if (!data.text) {
    throw new Error("No text extracted from PDF");
  }
  return data.text;
}

async function extractResumeInfo(resumeText: string): Promise<ResumeInfo> {
  const apiKey = process.env.CLAUDE_API_KEY;
  if (!apiKey) {
    throw new Error("CLAUDE_API_KEY not configured");
  }

  const anthropic = new Anthropic({ apiKey });
  
  console.log("[extract] Extracting structured data with Claude");

  const prompt = `Please analyze the following resume text and extract ONLY these specific fields in JSON format:
- name (full name of the person)
- email (email address)
- school (university/college name)
- graduationYear (year of graduation, just the year number)

Return ONLY valid JSON with these fields. If a field is not found, use null for that field.

Resume text:
${resumeText}`;

  const completion = await anthropic.messages.create({
    model: "claude-3-sonnet-20240229",
    max_tokens: 500,
    temperature: 0.1,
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

  // Extract JSON from response (Claude might wrap it in markdown)
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    console.error("Could not extract JSON from Claude response:", text);
    throw new Error("Failed to parse Claude response");
  }

  const parsed = JSON.parse(jsonMatch[0]) as ResumeInfo;
  return parsed;
}

async function fetchResumeFromStorage(storagePath: string): Promise<Buffer> {
  if (!adminStorage) {
    throw new Error("Firebase Storage not configured");
  }
  
  console.log(`[extract] Downloading resume from storage path ${storagePath}`);
  const bucket = adminStorage.bucket();
  const file = bucket.file(storagePath);

  const [exists] = await file.exists();
  if (!exists) {
    throw new Error(`Storage file does not exist at ${storagePath}`);
  }

  const [contents] = await file.download();
  return contents;
}

export async function POST(request: Request) {
  const body = (await request.json()) as ExtractTextBody;

  if (!body?.userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  if (!body.storagePath) {
    return NextResponse.json({ error: "Missing storagePath" }, { status: 400 });
  }

  try {
    console.log(`[extract] Processing resume for user ${body.userId}`);
    
    const buffer = await fetchResumeFromStorage(body.storagePath);
    const text = await extractTextFromPdf(buffer);

    console.log(`[extract] Successfully extracted ${text.length} characters`);

    // Extract structured information using Claude
    const info = await extractResumeInfo(text);

    console.log(`[extract] Extracted info:`, info);

    return NextResponse.json({ success: true, text, info });
  } catch (error) {
    console.error("[extract] Failed to extract text", error);
    return NextResponse.json({ 
      error: "Failed to extract text", 
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}

