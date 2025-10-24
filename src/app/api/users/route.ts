import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

const projectId = process.env.FIREBASE_SERVICE_ACCOUNT_KEY ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY).project_id : process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

export async function GET() {
  if (!projectId) {
    return NextResponse.json({ users: [] });
  }

  const snapshot = await adminDb.collection("users").get();
  const users = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  return NextResponse.json({ users });
}
