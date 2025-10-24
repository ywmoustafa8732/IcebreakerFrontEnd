import { NextResponse } from "next/server";

type GenerateTemplateBody = {
  userId: string;
  storagePath?: string;
  fileUrl?: string;
};

function getBackendBaseUrl() {
  const explicit = process.env.CLOUD_FUNCTIONS_BASE_URL ?? process.env.NEXT_PUBLIC_FUNCTIONS_BASE_URL;

  if (explicit) {
    return explicit.replace(/\/$/, "");
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

  if (!projectId) {
    return undefined;
  }

  return `https://us-central1-${projectId}.cloudfunctions.net/api`;
}

export async function POST(request: Request) {
  const body = (await request.json()) as GenerateTemplateBody;

  if (!body?.userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  if (!body.storagePath && !body.fileUrl) {
    return NextResponse.json({ error: "Provide storagePath or fileUrl" }, { status: 400 });
  }

  const baseUrl = getBackendBaseUrl();

  if (!baseUrl) {
    console.error("Template generation failed: backend URL not configured");
    return NextResponse.json({ error: "Backend functions URL not configured" }, { status: 500 });
  }

  try {
    const response = await fetch(`${baseUrl}/generate-template`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Template generation failed", response.status, errorText);
      return NextResponse.json({ error: "Failed to generate template" }, { status: 500 });
    }

    const data = await response.json();

    return NextResponse.json(data);
  } catch (error) {
    console.error("Template generation request failed", error);
    return NextResponse.json({ error: "Template generation request failed" }, { status: 500 });
  }
}

