import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { google } from "googleapis";

// Force dynamic rendering for this API route
export const dynamic = 'force-dynamic';

type RouteContext = {
  params: { runId: string };
};

// Gmail OAuth2 configuration
const GMAIL_CLIENT_ID = process.env.GMAIL_CLIENT_ID;
const GMAIL_CLIENT_SECRET = process.env.GMAIL_CLIENT_SECRET;
// GMAIL_REDIRECT_URI will be constructed dynamically from request origin

export async function POST(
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

    console.log(`[runs/${runId}/send] Sending email for user: ${userId}`);

    // Fetch the run data
    const runDoc = await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .doc(runId)
      .get();

    if (!runDoc.exists) {
      return NextResponse.json(
        { error: "Run not found" },
        { status: 404 }
      );
    }

    const runData = runDoc.data();

    // Check if run is approved
    if (runData?.status !== "approved") {
      return NextResponse.json(
        { error: "Email must be approved before sending" },
        { status: 400 }
      );
    }

    // Check if professor email exists
    if (!runData.professorEmail) {
      return NextResponse.json(
        { error: "Professor email not found. Cannot send email." },
        { status: 400 }
      );
    }

    // Check Gmail OAuth configuration
    if (!GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET) {
      console.error("[runs/send] Missing Gmail OAuth credentials");
      return NextResponse.json(
        { 
          error: "Gmail OAuth not configured", 
          details: "Please set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in .env.local"
        },
        { status: 500 }
      );
    }

    // Get user's Gmail tokens from Firestore
    const userDoc = await adminDb
      .collection("users")
      .doc(userId)
      .get();

    const userData = userDoc.data();
    const gmailTokens = userData?.gmailTokens;

    if (!gmailTokens || !gmailTokens.access_token) {
      return NextResponse.json(
        { 
          error: "Gmail not connected", 
          details: "Please connect your Gmail account first",
          needsAuth: true,
          authUrl: `/api/auth/gmail?userId=${userId}`
        },
        { status: 401 }
      );
    }

    // Set up Gmail API client
    // Use environment variable first, then fallback to dynamic origin
    // NEVER use localhost as fallback - it will break in production
    const origin = new URL(request.url).origin;
    const GMAIL_REDIRECT_URI = process.env.GMAIL_REDIRECT_URI || process.env.GOOGLE_OAUTH_REDIRECT_URI || `${origin}/api/auth/gmail/callback`;

    const oauth2Client = new google.auth.OAuth2(
      GMAIL_CLIENT_ID,
      GMAIL_CLIENT_SECRET,
      GMAIL_REDIRECT_URI
    );

    oauth2Client.setCredentials(gmailTokens);

    // Refresh token if needed
    try {
      const isExpired = gmailTokens.expiry_date && gmailTokens.expiry_date < Date.now();
      if (isExpired && gmailTokens.refresh_token) {
        console.log(`[runs/${runId}/send] Token expired, refreshing...`);
        oauth2Client.setCredentials({
          refresh_token: gmailTokens.refresh_token
        });
        const { credentials } = await oauth2Client.refreshAccessToken();
        // Update tokens in Firestore
        await adminDb
          .collection("users")
          .doc(userId)
          .update({
            gmailTokens: credentials
          });
        oauth2Client.setCredentials(credentials);
        console.log(`[runs/${runId}/send] ✓ Token refreshed`);
      } else if (isExpired && !gmailTokens.refresh_token) {
        console.warn(`[runs/${runId}/send] Token expired but no refresh_token available`);
        // Try to use the token anyway - might still work
      }
    } catch (refreshError: any) {
      console.error(`[runs/${runId}/send] Token refresh failed:`, refreshError);
      // If refresh fails, try to continue with original tokens
      // If that also fails, we'll catch it in the Gmail API call below
      if (refreshError.message?.includes("invalid_grant") || refreshError.message?.includes("revoked")) {
        // Token was revoked, user needs to reconnect
        return NextResponse.json(
          { 
            error: "Gmail authentication expired", 
            details: "Please reconnect your Gmail account",
            needsAuth: true,
            authUrl: `/api/auth/gmail?userId=${userId}`
          },
          { status: 401 }
        );
      }
    }

    const gmail = google.gmail({ version: "v1", auth: oauth2Client });

    // Prepare email
    const emailSubject = runData.subject || runData.runName || "Research Collaboration Inquiry";
    let emailBody = runData.body || runData.emailTemplate || "";
    const senderEmail = runData.candidateEmail || userData?.email || "";

    // Remove "Subject:" line from body if it exists (Claude sometimes includes it)
    emailBody = emailBody.replace(/^Subject:\s*.+?[\r\n]+/i, "").trim();

    console.log(`[runs/${runId}/send] Using subject from runData.subject: ${runData.subject}`);
    console.log(`[runs/${runId}/send] Final email subject: ${emailSubject}`);

    // Convert plain text to HTML format
    // Split by double line breaks (paragraphs) and wrap each in <p> tags
    const htmlBody = emailBody
      .split(/\n\n+/)
      .map((paragraph: string) => {
        // Handle line breaks within paragraphs (e.g., signature blocks)
        const lines = paragraph.split(/\n/).map((line: string) => line.trim()).filter(Boolean);
        if (lines.length > 1) {
          // Multiple lines in paragraph - join with <br/>
          return `<p>${lines.join('<br/>')}</p>`;
        }
        return `<p>${paragraph.trim()}</p>`;
      })
      .join('\n');

    console.log(`[runs/${runId}/send] Converted to HTML format`);

    // Check if there's a resume to attach
    let resumeBuffer: Buffer | null = null;
    let resumeFilename = "resume.pdf";
    
    if (runData.resumeUrl) {
      try {
        console.log(`[runs/${runId}/send] Fetching resume from: ${runData.resumeUrl}`);
        const resumeResponse = await fetch(runData.resumeUrl);
        if (resumeResponse.ok) {
          const arrayBuffer = await resumeResponse.arrayBuffer();
          resumeBuffer = Buffer.from(arrayBuffer);
          
          // Try to extract filename from URL
          const urlParts = runData.resumeUrl.split('/');
          const lastPart = urlParts[urlParts.length - 1];
          if (lastPart && lastPart.includes('.pdf')) {
            resumeFilename = decodeURIComponent(lastPart.split('?')[0]);
          }
          
          console.log(`[runs/${runId}/send] ✓ Resume fetched (${resumeBuffer.length} bytes), filename: ${resumeFilename}`);
        } else {
          console.warn(`[runs/${runId}/send] Failed to fetch resume: ${resumeResponse.status}`);
        }
      } catch (error) {
        console.error(`[runs/${runId}/send] Error fetching resume:`, error);
      }
    }

    // Create multipart email with both plain text and HTML (better for spam filters)
    const boundary = "----=_Part_" + Date.now();
    const boundaryAlt = "----=_Part_Alt_" + Date.now();
    
    let emailLines: string[];
    
    if (resumeBuffer) {
      // With attachment: use multipart/mixed
      const resumeBase64 = resumeBuffer.toString("base64");
      
      emailLines = [
        `From: ${senderEmail}`,
        `To: ${runData.professorEmail}`,
        `Subject: ${emailSubject}`,
        `MIME-Version: 1.0`,
        `Content-Type: multipart/mixed; boundary="${boundary}"`,
        "",
        `--${boundary}`,
        `Content-Type: multipart/alternative; boundary="${boundaryAlt}"`,
        "",
        `--${boundaryAlt}`,
        `Content-Type: text/plain; charset="UTF-8"`,
        `Content-Transfer-Encoding: 7bit`,
        "",
        emailBody,
        "",
        `--${boundaryAlt}`,
        `Content-Type: text/html; charset="UTF-8"`,
        `Content-Transfer-Encoding: 7bit`,
        "",
        htmlBody,
        "",
        `--${boundaryAlt}--`,
        "",
        `--${boundary}`,
        `Content-Type: application/pdf; name="${resumeFilename}"`,
        `Content-Transfer-Encoding: base64`,
        `Content-Disposition: attachment; filename="${resumeFilename}"`,
        "",
        resumeBase64,
        "",
        `--${boundary}--`
      ];
    } else {
      // Without attachment: use multipart/alternative
      emailLines = [
        `From: ${senderEmail}`,
        `To: ${runData.professorEmail}`,
        `Subject: ${emailSubject}`,
        `MIME-Version: 1.0`,
        `Content-Type: multipart/alternative; boundary="${boundary}"`,
        "",
        `--${boundary}`,
        `Content-Type: text/plain; charset="UTF-8"`,
        `Content-Transfer-Encoding: 7bit`,
        "",
        emailBody,
        "",
        `--${boundary}`,
        `Content-Type: text/html; charset="UTF-8"`,
        `Content-Transfer-Encoding: 7bit`,
        "",
        htmlBody,
        "",
        `--${boundary}--`
      ];
    }
    
    const email = emailLines.join("\r\n");

    // Encode email to base64
    const encodedEmail = Buffer.from(email)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    console.log(`[runs/${runId}/send] Sending email to: ${runData.professorEmail}`);
    console.log(`[runs/${runId}/send] Subject: ${emailSubject}`);
    console.log(`[runs/${runId}/send] Body preview: ${emailBody.substring(0, 100)}...`);
    console.log(`[runs/${runId}/send] Resume attached: ${resumeBuffer ? 'Yes' : 'No'}`);

    // Send email
    await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodedEmail
      }
    });

    // Update run status to sent
    await adminDb
      .collection("users")
      .doc(userId)
      .collection("runs")
      .doc(runId)
      .update({
        status: "sent",
        sentAt: new Date().toISOString()
      });

    console.log(`[runs/${runId}/send] ✓ Email sent successfully`);

    return NextResponse.json({ 
      success: true,
      message: "Email sent successfully"
    });
  } catch (error) {
    console.error(`[runs/send] Error:`, error);
    
    // Handle specific Gmail API errors
    if (error instanceof Error) {
      if (error.message.includes("invalid_grant")) {
        return NextResponse.json(
          { 
            error: "Gmail authentication expired", 
            details: "Please reconnect your Gmail account",
            needsAuth: true 
          },
          { status: 401 }
        );
      }
    }

    return NextResponse.json(
      { 
        error: "Failed to send email",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

