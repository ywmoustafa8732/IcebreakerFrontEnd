import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const snapshot = await adminDb.collection("drafts").orderBy("updatedAt", "desc").limit(50).get();
  const drafts = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  return NextResponse.json({ drafts });
}

export async function POST(request: Request) {
  const body = await request.json();
  const userId = body.userId ?? "anonymous";
  const rate = consumeRateLimit(`drafts:${userId}`);

  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded", retryAfter: rate.retryAfter }, { status: 429 });
  }

  const draft = {
    subject: body.subject,
    html: body.html,
    to: body.to,
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const doc = await adminDb.collection("drafts").add(draft);
  return NextResponse.json({ id: doc.id, ...draft });
}
