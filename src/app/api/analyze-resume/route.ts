import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

type AnalyzeResumeBody = {
  resumeText: string;
};

type ResumeInfo = {
  emailTemplate?: string;
  name?: string;
  email?: string;
};

export async function POST(request: Request) {
  const body = (await request.json()) as AnalyzeResumeBody;

  if (!body?.resumeText) {
    return NextResponse.json({ error: "Missing resumeText" }, { status: 400 });
  }

  const apiKey = process.env.CLAUDE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "CLAUDE_API_KEY not configured" }, { status: 500 });
  }

  try {
    const anthropic = new Anthropic({ apiKey });
    
    console.log("[analyze-resume] Extracting structured data with Claude");

    const prompt = `You are a professional email writer. Based on the following resume, create a professional introduction email that is properly formatted with:

1. A compelling subject line
2. A professional greeting
3. Well-structured body paragraphs (3-4 paragraphs) that cover:
   - Brief introduction with name and current role/education
   - Key skills and experiences
   - Notable accomplishments
   - Interest in connecting/collaborating
4. Professional closing
5. Signature with name

The email should be warm, professional, written in first person, and ready to send.

Return ONLY valid JSON with these fields:
- emailTemplate (the complete formatted email including Subject:, greeting, body, closing, and signature)
- name (full name of the person)
- email (email address)

Format the emailTemplate like this:
Subject: [compelling subject line]

Dear [Hiring Manager/Recipient],

[First paragraph: introduction]

[Second paragraph: skills and experience]

[Third paragraph: accomplishments]

[Fourth paragraph: closing and call to action]

Best regards,
[Name]

Resume text:
${body.resumeText}`;

    const completion = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4000,
      temperature: 0.7,
      messages: [
        {
          role: "user",
          content: prompt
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
    
    console.log("[analyze-resume] Extracted info:", parsed);

    return NextResponse.json({ success: true, info: parsed });
  } catch (error) {
    console.error("[analyze-resume] Failed to analyze resume", error);
    return NextResponse.json({ 
      error: "Failed to analyze resume", 
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}

