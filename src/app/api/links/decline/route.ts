import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { requestId, userId } = body;

    if (!requestId || !userId) {
      return NextResponse.json({ error: "Missing requestId or userId" }, { status: 400 });
    }

    const requestRef = adminDb.collection("linkRequests").doc(requestId);
    const requestSnap = await requestRef.get();

    if (!requestSnap.exists) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    const requestData = requestSnap.data();
    if (!requestData) {
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
    }

    if (requestData.status !== "pending") {
      return NextResponse.json({ error: "Request already processed" }, { status: 400 });
    }

    if (requestData.toUserId !== userId && requestData.fromUserId !== userId) {
      return NextResponse.json({ error: "You are not authorized to update this request" }, { status: 403 });
    }

    const now = new Date().toISOString();
    await requestRef.update({
      status: requestData.toUserId === userId ? "declined" : "cancelled",
      updatedAt: now,
      resolvedAt: now
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[links/decline] POST error:", error);
    return NextResponse.json(
      {
        error: "Failed to update connection request",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
