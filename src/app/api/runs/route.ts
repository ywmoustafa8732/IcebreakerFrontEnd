import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const snapshot = await adminDb.collection("runs").orderBy("createdAt", "desc").limit(20).get();
  const runs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  return NextResponse.json({ runs });
}

export async function POST(request: Request) {
  const body = await request.json();
  const userId = body.userId ?? "anonymous";
  const rate = consumeRateLimit(`runs:${userId}`);

  if (!rate.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded", retryAfter: rate.retryAfter }, { status: 429 });
  }

  const run = {
    name: body.name,
    institution: body.institution,
    template: body.template,
    createdAt: new Date()
  };

  const doc = await adminDb.collection("runs").add(run);
  return NextResponse.json({ id: doc.id, ...run });
}
