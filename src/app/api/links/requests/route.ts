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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const type = searchParams.get("type") ?? "incoming";
    const status = searchParams.get("status") ?? "pending";

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    let query = adminDb.collection("linkRequests").where("status", "==", status);

    if (type === "outgoing") {
      query = query.where("fromUserId", "==", userId);
    } else if (type === "all") {
      query = query.where("participants", "array-contains", userId);
    } else {
      query = query.where("toUserId", "==", userId);
    }

    const requestsSnapshot = await query.get();

    const requests = await Promise.all(
      requestsSnapshot.docs.map(async (doc) => {
        const data = doc.data();
        const fromProfile = data.fromUserProfile;
        const toProfile = data.toUserProfile;

        // Fallback to live profile if cached profile missing important details
        if (!fromProfile || !fromProfile.name) {
          const fromDoc = await adminDb.collection("users").doc(data.fromUserId).get();
          data.fromUserProfile = buildProfileSummary(fromDoc.data()?.profile, data.fromUserId);
        }

        if (!toProfile || !toProfile.name) {
          const toDoc = await adminDb.collection("users").doc(data.toUserId).get();
          data.toUserProfile = buildProfileSummary(toDoc.data()?.profile, data.toUserId);
        }

        return {
          id: doc.id,
          ...data
        };
      })
    );

    return NextResponse.json({ requests });
  } catch (error) {
    console.error("[links/requests] GET error:", error);
    return NextResponse.json(
      {
        error: "Failed to load connection requests",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
