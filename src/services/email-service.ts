import { adminDb } from "@/lib/firebase-admin";
import { getGmailClient } from "@/lib/google-oauth";

const draftsCollection = adminDb.collection("drafts");
const approvalsCollection = adminDb.collection("approvals");

export async function approveDraft(draftId: string, approverId: string) {
  await approvalsCollection.doc(draftId).set({ approverId, approvedAt: new Date() });
  await draftsCollection.doc(draftId).update({ status: "approved", approvedBy: approverId });
}

export async function sendDraft(options: { draftId: string; oauthTokens: { access_token: string; refresh_token?: string } }) {
  const draftDoc = await draftsCollection.doc(options.draftId).get();
  if (!draftDoc.exists) {
    throw new Error("Draft not found");
  }

  const draft = draftDoc.data() as { to: string; subject: string; html: string; userId: string };

  const gmail = await getGmailClient(options.oauthTokens);

  const message = [
    `To: ${draft.to}`,
    `Subject: ${draft.subject}`,
    "Content-Type: text/html; charset=utf-8",
    "",
    draft.html
  ].join("\n");

  const encodedMessage = Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw: encodedMessage
    }
  });

  await draftsCollection.doc(options.draftId).update({ status: "sent", sentAt: new Date() });
}
