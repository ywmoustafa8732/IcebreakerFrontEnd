import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";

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
    const { requestId, userId } = body;

    if (!requestId || !userId) {
      return NextResponse.json({ error: "Missing requestId or userId" }, { status: 400 });
    }

    const requestRef = adminDb.collection("linkRequests").doc(requestId);

    const result = await adminDb.runTransaction(async (txn) => {
      const requestSnap = await txn.get(requestRef);

      if (!requestSnap.exists) {
        throw new Error("Request not found");
      }

      const requestData = requestSnap.data();
      if (!requestData) {
        throw new Error("Invalid request data");
      }

      if (requestData.status !== "pending") {
        throw new Error("Request is no longer pending");
      }

      if (requestData.toUserId !== userId) {
        throw new Error("You are not authorized to accept this request");
      }

      const fromUserId: string = requestData.fromUserId;
      const toUserId: string = requestData.toUserId;
      const sortedMembers = [fromUserId, toUserId].sort();
      const linkId = `${sortedMembers[0]}_${sortedMembers[1]}`;

      const fromUserRef = adminDb.collection("users").doc(fromUserId);
      const toUserRef = adminDb.collection("users").doc(toUserId);
      const linkRef = adminDb.collection("links").doc(linkId);

      const [fromUserSnap, toUserSnap, linkSnap] = await Promise.all([
        txn.get(fromUserRef),
        txn.get(toUserRef),
        txn.get(linkRef)
      ]);

      if (!fromUserSnap.exists || !toUserSnap.exists) {
        throw new Error("User profile not found");
      }

      const fromProfile = fromUserSnap.data()?.profile;
      const toProfile = toUserSnap.data()?.profile;

      const now = new Date().toISOString();

      txn.update(requestRef, {
        status: "accepted",
        acceptedAt: now,
        updatedAt: now
      });

      if (!linkSnap.exists) {
        txn.set(linkRef, {
          members: sortedMembers,
          memberDetails: {
            [fromUserId]: buildProfileSummary(fromProfile, fromUserId),
            [toUserId]: buildProfileSummary(toProfile, toUserId)
          },
          createdAt: now,
          updatedAt: now
        });

        txn.update(fromUserRef, { "profile.linkCount": FieldValue.increment(1) });
        txn.update(toUserRef, { "profile.linkCount": FieldValue.increment(1) });
      } else {
        txn.update(linkRef, {
          updatedAt: now,
          memberDetails: {
            [fromUserId]: buildProfileSummary(fromProfile, fromUserId),
            [toUserId]: buildProfileSummary(toProfile, toUserId)
          }
        });
      }

      return {
        linkId,
        fromUserId,
        toUserId
      };
    });

    return NextResponse.json({ success: true, linkId: result.linkId });
  } catch (error) {
    console.error("[links/accept] POST error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to accept connection request";
    const statusMessage = message.toLowerCase();
    const status = statusMessage.includes("not found") ? 404 : statusMessage.includes("authorize") ? 403 : statusMessage.includes("pending") ? 400 : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
