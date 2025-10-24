import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

export async function GET() {
  const snapshot = await adminDb
    .collection("emailTemplates")
    .orderBy("timestamp", "desc")
    .limit(20)
    .get();

  const templates = snapshot.docs.map((doc) => {
    const data = doc.data() as Record<string, unknown>;
    const rawTimestamp = data.timestamp as { toDate?: () => Date } | string | undefined;

    const timestamp =
      typeof rawTimestamp === "string"
        ? rawTimestamp
        : rawTimestamp?.toDate
          ? rawTimestamp.toDate().toISOString()
          : new Date().toISOString();

    return { id: doc.id, ...data, timestamp };
  });

  return NextResponse.json({ templates });
}
