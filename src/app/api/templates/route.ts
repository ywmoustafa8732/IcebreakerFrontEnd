import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ 
        error: "Missing userId parameter",
        details: "Please provide userId as a query parameter" 
      }, { status: 400 });
    }

    // Query runs from user's subcollection: users/{userId}/runs
    console.log(`[templates] Fetching runs for user: ${userId}`);
    const snapshot = await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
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

      // Backwards compatibility: normalize emailTemplate to body
      const normalizedData = {
        ...data,
        body: data.body || data.emailTemplate || "",
      };

      return { id: doc.id, ...normalizedData, timestamp };
    });

    console.log(`[templates] ✓ Retrieved ${templates.length} runs for user ${userId}`);
    return NextResponse.json({ templates });
  } catch (error) {
    console.error("[templates] GET failed:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    // Check if it's a Firestore index error
    if (errorMessage.includes("index") || errorMessage.includes("FAILED_PRECONDITION")) {
      return NextResponse.json({ 
        error: "Database index required",
        details: "A Firestore index is required for this query. The error message should contain a link to create the index.",
        indexError: errorMessage,
        templates: []
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      error: "Failed to fetch templates",
      details: errorMessage,
      templates: [] 
    }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      userId, 
      runName, 
      candidateName, 
      candidateEmail, 
      emailTemplate, 
      body: emailBody,
      subject, 
      summary, 
      professorName, 
      professorTitle, 
      professorResearch,
      professorEmail,
      professorUrl,
      resumeUrl,
      campaign
    } = body;

    // Accept either body or emailTemplate (backwards compatibility)
    const actualBody = emailBody || emailTemplate;

    if (!userId || !actualBody) {
      console.error("[templates] Missing required fields:", { userId: !!userId, body: !!actualBody });
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Log what we received for debugging
    console.log(`[templates] Creating run with subject: ${subject || "Research Collaboration Opportunity"}`);
    console.log(`[templates] Resume URL provided: ${resumeUrl ? 'Yes' : 'No'}`);
    console.log(`[templates] Campaign: ${campaign || 'Uncategorized'}`);

    // Create the run document (no longer storing userId in the document since it's in the path)
    const runDoc = {
      runName: runName || "Unnamed Run",
      candidateName: candidateName || "",
      candidateEmail: candidateEmail || "",
      subject: subject || "Research Collaboration Opportunity",
      body: actualBody,
      summary: summary || "",
      professorName: professorName || "",
      professorTitle: professorTitle || "",
      professorResearch: professorResearch || "",
      professorEmail: professorEmail || "",
      professorUrl: professorUrl || "",
      resumeUrl: resumeUrl || "",
      campaign: campaign || "Uncategorized",
      timestamp: new Date().toISOString(),
      status: "draft"
    };

    // Store in users/{userId}/runs subcollection
    console.log(`[templates] Creating run for user: ${userId}`);
    const docRef = await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .add(runDoc);

    console.log(`[templates] ✓ Created new run: ${docRef.id} for user: ${userId}`);

    return NextResponse.json({ 
      success: true, 
      templateId: docRef.id,
      template: { id: docRef.id, userId, ...runDoc }
    });
  } catch (error) {
    console.error("[templates] POST failed:", error);
    
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    // Check if it's a Firestore NOT_FOUND error
    if (errorMessage.includes("NOT_FOUND") || errorMessage.includes("5")) {
      return NextResponse.json({ 
        error: "Firestore database not initialized",
        details: "Please create a Firestore database in your Firebase Console at https://console.firebase.google.com/project/icebreaker-a1b77/firestore",
        instructions: "Go to Firebase Console > Firestore Database > Create Database > Start in production mode > Choose a region"
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      error: "Failed to create template",
      details: errorMessage
    }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const runId = searchParams.get("runId");

    if (!userId || !runId) {
      return NextResponse.json({ 
        error: "Missing required parameters",
        details: "Please provide both userId and runId as query parameters" 
      }, { status: 400 });
    }

    console.log(`[templates] Deleting run ${runId} for user: ${userId}`);
    
    // Delete the run from users/{userId}/runs/{runId}
    await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .doc(runId)
      .delete();

    console.log(`[templates] ✓ Deleted run: ${runId}`);

    return NextResponse.json({ 
      success: true,
      message: "Run deleted successfully"
    });
  } catch (error) {
    console.error("[templates] DELETE failed:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    return NextResponse.json({ 
      error: "Failed to delete run",
      details: errorMessage
    }, { status: 500 });
  }
}
