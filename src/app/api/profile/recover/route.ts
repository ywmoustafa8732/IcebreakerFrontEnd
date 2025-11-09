import { NextResponse } from "next/server";
import { FieldValue, WriteBatch } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase-admin";
import { isAdminEmail } from "@/lib/admin";

const BATCH_THRESHOLD = 400;

async function runBatched(operations: ((batch: WriteBatch) => void)[]) {
  if (operations.length === 0) return;

  let batch = adminDb.batch();
  let opCount = 0;

  for (const op of operations) {
    op(batch);
    opCount += 1;

    if (opCount >= BATCH_THRESHOLD) {
      await batch.commit();
      batch = adminDb.batch();
      opCount = 0;
    }
  }

  if (opCount > 0) {
    await batch.commit();
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, requesterId } = body as { userId?: string; requesterId?: string };

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const targetRef = adminDb.collection("users").doc(userId);
    const targetDoc = await targetRef.get();

    if (!targetDoc.exists) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const requester = requesterId || userId;
    const requesterDoc = await adminDb.collection("users").doc(requester).get();
    const requesterData = requesterDoc.data();
    const requesterEmail =
      requesterData?.profile?.email || requesterData?.email || requesterData?.gmailTokens?.email || null;
    const requesterIsAdmin = isAdminEmail(requesterEmail);

    if (requester !== userId && !requesterIsAdmin) {
      return NextResponse.json(
        { error: "You are not authorized to recover this profile" },
        { status: 403 }
      );
    }

    const data = targetDoc.data();

    if (data?.profileStatus !== "deleted") {
      return NextResponse.json(
        { error: "Profile is not in a recoverable state" },
        { status: 409 }
      );
    }

    const recoverUntil = data?.profileRecoverUntil ? new Date(data.profileRecoverUntil) : null;
    if (!recoverUntil || recoverUntil.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "Recovery window has expired", expired: true },
        { status: 410 }
      );
    }

    const profileBackup = data?.profileBackup;
    if (!profileBackup) {
      return NextResponse.json(
        { error: "No backup available to recover" },
        { status: 500 }
      );
    }

    const archivedPostsSnapshot = await targetRef.collection("archivedPosts").get();
    const userPostsRef = targetRef.collection("posts");

    const operations: ((batch: WriteBatch) => void)[] = [];

    archivedPostsSnapshot.docs.forEach((doc) => {
      const { archivedAt, ...postData } = doc.data();
      const globalPostRef = adminDb.collection("posts").doc(doc.id);
      const userPostRef = userPostsRef.doc(doc.id);
      const archivedRef = doc.ref;

      operations.push((batch) => batch.set(globalPostRef, postData));
      operations.push((batch) => batch.set(userPostRef, postData));
      operations.push((batch) => batch.delete(archivedRef));
    });

    await runBatched(operations);

    await targetRef.set(
      {
        profile: profileBackup,
        profileStatus: FieldValue.delete(),
        profileDeletedAt: FieldValue.delete(),
        profileRecoverUntil: FieldValue.delete(),
        profileBackup: FieldValue.delete(),
        profileDeletedBy: FieldValue.delete(),
        profileDeletedReason: FieldValue.delete(),
        profileRecoveredAt: new Date().toISOString()
      },
      { merge: true }
    );

    console.log("[profile/recover] Profile recovered for user:", userId, "by:", requester);

    return NextResponse.json({
      success: true,
      restoredPosts: archivedPostsSnapshot.size
    });
  } catch (error) {
    console.error("[profile/recover] POST error:", error);
    return NextResponse.json(
      { error: "Failed to recover profile", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { FieldValue, WriteBatch } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase-admin";
import { isAdminEmail } from "@/lib/admin";

const BATCH_THRESHOLD = 400;

async function runBatched(operations: ((batch: WriteBatch) => void)[]) {
  if (operations.length === 0) return;

  let batch = adminDb.batch();
  let opCount = 0;

  for (const op of operations) {
    op(batch);
    opCount += 1;

    if (opCount >= BATCH_THRESHOLD) {
      await batch.commit();
      batch = adminDb.batch();
      opCount = 0;
    }
  }

  if (opCount > 0) {
    await batch.commit();
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, requesterId } = body as { userId?: string; requesterId?: string };

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const targetRef = adminDb.collection("users").doc(userId);
    const targetDoc = await targetRef.get();

    if (!targetDoc.exists) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const requester = requesterId || userId;
    const requesterDoc = await adminDb.collection("users").doc(requester).get();
    const requesterData = requesterDoc.data();
    const requesterEmail =
      requesterData?.profile?.email || requesterData?.email || requesterData?.gmailTokens?.email || null;
    const requesterIsAdmin = isAdminEmail(requesterEmail);

    if (requester !== userId && !requesterIsAdmin) {
      return NextResponse.json(
        { error: "You are not authorized to recover this profile" },
        { status: 403 }
      );
    }

    const data = targetDoc.data();

    if (data?.profileStatus !== "deleted") {
      return NextResponse.json(
        { error: "Profile is not in a recoverable state" },
        { status: 409 }
      );
    }

    const recoverUntil = data?.profileRecoverUntil ? new Date(data.profileRecoverUntil) : null;
    if (!recoverUntil || recoverUntil.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "Recovery window has expired", expired: true },
        { status: 410 }
      );
    }

    const profileBackup = data?.profileBackup;
    if (!profileBackup) {
      return NextResponse.json(
        { error: "No backup available to recover" },
        { status: 500 }
      );
    }

    const archivedPostsSnapshot = await targetRef.collection("archivedPosts").get();
    const userPostsRef = targetRef.collection("posts");

    const operations: ((batch: WriteBatch) => void)[] = [];

    archivedPostsSnapshot.docs.forEach((doc) => {
      const { archivedAt, ...postData } = doc.data();
      const globalPostRef = adminDb.collection("posts").doc(doc.id);
      const userPostRef = userPostsRef.doc(doc.id);
      const archivedRef = doc.ref;

      operations.push((batch) => batch.set(globalPostRef, postData));
      operations.push((batch) => batch.set(userPostRef, postData));
      operations.push((batch) => batch.delete(archivedRef));
    });

    await runBatched(operations);

    await targetRef.set(
      {
        profile: profileBackup,
        profileStatus: FieldValue.delete(),
        profileDeletedAt: FieldValue.delete(),
        profileRecoverUntil: FieldValue.delete(),
        profileBackup: FieldValue.delete(),
        profileDeletedBy: FieldValue.delete(),
        profileDeletedReason: FieldValue.delete(),
        profileRecoveredAt: new Date().toISOString()
      },
      { merge: true }
    );

    console.log("[profile/recover] Profile recovered for user:", userId, "by:", requester);

    return NextResponse.json({
      success: true,
      restoredPosts: archivedPostsSnapshot.size
    });
  } catch (error) {
    console.error("[profile/recover] POST error:", error);
    return NextResponse.json(
      { error: "Failed to recover profile", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}


