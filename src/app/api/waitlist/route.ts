import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingDoc = await adminDb
      .collection("waitlist")
      .where("email", "==", email.toLowerCase())
      .get();

    if (!existingDoc.empty) {
      return NextResponse.json(
        { message: "Already on waitlist", alreadyExists: true },
        { status: 200 }
      );
    }

    // Add to waitlist collection
    await adminDb.collection("waitlist").add({
      email: email.toLowerCase(),
      createdAt: new Date().toISOString(),
      source: "sign-in-page",
      notified: false
    });

    console.log(`[waitlist] ✓ Added ${email} to waitlist`);

    return NextResponse.json({ 
      success: true,
      message: "Added to waitlist"
    });
  } catch (error) {
    console.error("[waitlist] Error:", error);
    return NextResponse.json(
      { error: "Failed to join waitlist" },
      { status: 500 }
    );
  }
}

// GET endpoint to fetch waitlist count (optional)
export async function GET() {
  try {
    const snapshot = await adminDb.collection("waitlist").count().get();
    const count = snapshot.data().count;

    return NextResponse.json({ count });
  } catch (error) {
    console.error("[waitlist] Error getting count:", error);
    return NextResponse.json(
      { error: "Failed to get waitlist count" },
      { status: 500 }
    );
  }
}


