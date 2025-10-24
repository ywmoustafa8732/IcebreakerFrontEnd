import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

export async function GET(_: Request, { params }: { params: { runId: string } }) {
  const doc = await adminDb.collection("runs").doc(params.runId).get();
  if (!doc.exists) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }
  return NextResponse.json({ id: doc.id, ...doc.data() });
}

export async function PATCH(request: Request, { params }: { params: { runId: string } }) {
  const updates = await request.json();
  await adminDb.collection("runs").doc(params.runId).update({ ...updates, updatedAt: new Date() });
  return NextResponse.json({ status: "updated" });
}
