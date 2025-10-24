import { cookies } from "next/headers";

import { adminAuth } from "@/lib/firebase-admin";

export async function getServerUser() {
  const sessionCookie = cookies().get("__session")?.value;
  if (!sessionCookie) {
    return null;
  }

  try {
    const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
    return decoded;
  } catch (error) {
    console.error("Failed to verify session cookie", error);
    return null;
  }
}
