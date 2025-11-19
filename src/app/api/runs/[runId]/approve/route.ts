import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

type RouteContext = {
  params: { runId: string };
};

export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    const body = await request.json();
    const { userId } = body;
    const { runId } = params;

    if (!userId || !runId) {
      return NextResponse.json(
        { error: "Missing userId or runId" },
        { status: 400 }
      );
    }

    console.log(`[runs/${runId}/approve] Approving run for user: ${userId}`);

    // Update the run status to approved
    await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .doc(runId)
      .update({
        status: "approved",
        approvedAt: new Date().toISOString()
      });

    console.log(`[runs/${runId}/approve] ✓ Run approved successfully`);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(`[runs/approve] Error:`, error);
    return NextResponse.json(
      { error: "Failed to approve run" },
      { status: 500 }
    );
  }
}

