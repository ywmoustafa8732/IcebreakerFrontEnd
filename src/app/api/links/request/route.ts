import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

function buildProfileSummary(profile: any, userId: string) {
  if (!profile) {
    return {
      userId,
      name: "Unknown user",
      profilePictureUrl: null,
      currentSchool: null,
      educationLevel: null,
      researchInterests: []
    };
  }

  return {
    userId,
    name: profile.name ?? "Unknown user",
    profilePictureUrl: profile.profilePictureUrl ?? null,
    currentSchool: profile.currentSchool ?? null,
    educationLevel: profile.educationLevel ?? null,
    researchInterests: Array.isArray(profile.researchInterests) ? profile.researchInterests : []
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fromUserId, toUserId, message } = body;

    if (!fromUserId || !toUserId) {
      return NextResponse.json({ error: "Missing fromUserId or toUserId" }, { status: 400 });
    }

    if (fromUserId === toUserId) {
      return NextResponse.json({ error: "You cannot connect with yourself" }, { status: 400 });
    }

    const [fromUserDoc, toUserDoc] = await Promise.all([
      adminDb.collection("users").doc(fromUserId).get(),
      adminDb.collection("users").doc(toUserId).get()
    ]);

    if (!fromUserDoc.exists || !toUserDoc.exists) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const fromProfile = fromUserDoc.data()?.profile;
    const toProfile = toUserDoc.data()?.profile;

    if (!fromProfile || !toProfile) {
      return NextResponse.json({ error: "Incomplete user profile" }, { status: 400 });
    }

    // Prevent duplicate links
    const existingLinks = await adminDb
      .collection("links")
      .where("members", "array-contains", fromUserId)
      .get();

    const alreadyLinked = existingLinks.docs.some((doc) => {
      const members = (doc.data().members || []) as string[];
      return members.includes(toUserId);
    });

    if (alreadyLinked) {
      return NextResponse.json({ error: "You are already linked" }, { status: 409 });
    }

    // Check for existing pending requests (both directions)
    const existingRequests = await adminDb
      .collection("linkRequests")
      .where("participants", "array-contains", fromUserId)
      .get();

    const conflictingRequest = existingRequests.docs.find((doc) => {
      const data = doc.data();
      return (
        data.status === "pending" &&
        Array.isArray(data.participants) &&
        data.participants.includes(toUserId)
      );
    });

    if (conflictingRequest) {
      return NextResponse.json(
        {
          error: "A pending request already exists",
          requestId: conflictingRequest.id,
          status: conflictingRequest.data().status
        },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();
    const payload = {
      fromUserId,
      toUserId,
      participants: [fromUserId, toUserId],
      status: "pending" as const,
      message: typeof message === "string" && message.trim().length ? message.trim().slice(0, 500) : null,
      createdAt: now,
      updatedAt: now,
      fromUserProfile: buildProfileSummary(fromProfile, fromUserId),
      toUserProfile: buildProfileSummary(toProfile, toUserId)
    };

    const docRef = await adminDb.collection("linkRequests").add(payload);

    return NextResponse.json({ success: true, requestId: docRef.id, status: "pending" });
  } catch (error) {
    console.error("[links/request] POST error:", error);
    return NextResponse.json(
      {
        error: "Failed to send connection request",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
