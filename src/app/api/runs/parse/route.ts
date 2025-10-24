import { NextResponse } from "next/server";

import { extractResumeInsights } from "@/services/resume-service";
import { parseResume } from "@/lib/openai-client";

// NOTE: Deprecated in favor of /api/templates/generate calling the backend function directly.
export async function POST(request: Request) {
  const body = await request.json();

  if (!body.fileUrl) {
    return NextResponse.json({ error: "Missing resume file" }, { status: 400 });
  }

  try {
    const result = await extractResumeInsights({ fileUrl: body.fileUrl, fileName: body.fileName });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to process resume", error);

    if (body.text) {
      try {
        const candidate = await parseResume(body.text);
        return NextResponse.json({ candidate, emailDraft: null });
      } catch (fallbackError) {
        console.error("Fallback resume parse failed", fallbackError);
      }
    }

    return NextResponse.json({ error: "Parse failed" }, { status: 500 });
  }
}
