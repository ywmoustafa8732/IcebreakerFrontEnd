import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

// GET a single run
export async function GET(
  request: Request,
  { params }: { params: { runId: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId parameter" },
        { status: 400 }
      );
    }

    console.log(`[runs/${params.runId}] Fetching run for user: ${userId}`);

    // Get the specific run document
    const runDoc = await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .doc(params.runId)
      .get();

    if (!runDoc.exists) {
      console.log(`[runs/${params.runId}] Run not found`);
      return NextResponse.json({ error: "Run not found" }, { status: 404 });
    }

    const runData = runDoc.data();
    const timestamp =
      typeof runData?.timestamp === "string"
        ? runData.timestamp
        : runData?.timestamp?.toDate
          ? runData.timestamp.toDate().toISOString()
          : new Date().toISOString();

    console.log(`[runs/${params.runId}] ✓ Retrieved run:`, runData?.runName);

    // Backwards compatibility: normalize emailTemplate to body
    const normalizedRun = {
      ...runData,
      body: runData?.body || runData?.emailTemplate || "",
    };

    return NextResponse.json({
      run: {
        id: runDoc.id,
        ...normalizedRun,
        timestamp
      }
    });
  } catch (error) {
    console.error(`[runs/${params.runId}] GET failed:`, error);
    return NextResponse.json(
      {
        error: "Failed to fetch run",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}

// PATCH (update) a run
export async function PATCH(
  request: Request,
  { params }: { params: { runId: string } }
) {
  try {
    const body = await request.json();
    const { userId, subject, body: emailBody, professorEmail } = body;

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    if (!subject && !emailBody && professorEmail === undefined) {
      return NextResponse.json(
        { error: "Missing fields to update" },
        { status: 400 }
      );
    }

    console.log(`[runs/${params.runId}] Updating run for user: ${userId}`);

    // Build update object
    const updateData: any = {};
    if (subject) updateData.subject = subject;
    if (emailBody) updateData.body = emailBody;
    if (professorEmail !== undefined) updateData.professorEmail = professorEmail;
    updateData.updatedAt = new Date().toISOString();

    // Update the run document
    await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .doc(params.runId)
      .update(updateData);

    console.log(`[runs/${params.runId}] ✓ Updated successfully`);

    return NextResponse.json({
      success: true,
      message: "Run updated successfully"
    });
  } catch (error) {
    console.error(`[runs/${params.runId}] PATCH failed:`, error);
    return NextResponse.json(
      {
        error: "Failed to update run",
        details: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}
