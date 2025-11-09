import { NextResponse } from "next/server";
import { FieldValue, WriteBatch } from "firebase-admin/firestore";

import { adminDb } from "@/lib/firebase-admin";
import type { UserProfile, ProfileFormData, EducationLevel } from "@/types/profile";
import { isAdminEmail } from "@/lib/admin";

const RECOVERY_WINDOW_DAYS = 30;
const BATCH_THRESHOLD = 400;

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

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

async function purgeIfExpired(userId: string, userData?: FirebaseFirestore.DocumentData | null) {
  if (!userData) return userData;

  if (userData.profileStatus === "deleted" && userData.profileRecoverUntil) {
    const recoverUntil = new Date(userData.profileRecoverUntil);
    if (recoverUntil.getTime() <= Date.now()) {
      console.log("[profile] Purging expired deletion for user:", userId);

      const archivedPostsRefs = await adminDb
        .collection("users")
        .doc(userId)
        .collection("archivedPosts")
        .listDocuments();

      if (archivedPostsRefs.length > 0) {
        const deleteOps = archivedPostsRefs.map((docRef) => (batch: WriteBatch) => batch.delete(docRef));
        await runBatched(deleteOps);
      }

      await adminDb
        .collection("users")
        .doc(userId)
        .set(
          {
            profileStatus: "purged",
            profilePurgedAt: new Date().toISOString(),
            profileDeletedAt: FieldValue.delete(),
            profileRecoverUntil: FieldValue.delete(),
            profileBackup: FieldValue.delete(),
            profileDeletedBy: FieldValue.delete(),
            profileDeletedReason: FieldValue.delete()
          },
          { merge: true }
        );

      const refreshed = await adminDb.collection("users").doc(userId).get();
      return refreshed.data();
    }
  }

  return userData;
}

/**
 * GET /api/profile?userId=<userId>
 * Fetch user profile
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const includeDeleted = searchParams.get("includeDeleted") === "true";

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    const userDoc = await adminDb
      .collection("users")
      .doc(userId)
      .get();

    if (!userDoc.exists) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const userData = await purgeIfExpired(userId, userDoc.data());
    const status = userData?.profileStatus || "active";

    if (status === "deleted") {
      if (includeDeleted) {
        return NextResponse.json({
          profile: null,
          deleted: true,
          deletedAt: userData?.profileDeletedAt || null,
          recoverUntil: userData?.profileRecoverUntil || null
        });
      }

      return NextResponse.json(
        {
          error: "Profile deleted",
          deleted: true,
          recoverUntil: userData?.profileRecoverUntil || null
        },
        { status: 410 }
      );
    }

    if (status === "purged") {
      return NextResponse.json(
        { profile: null },
        { status: 404 }
      );
    }

    const profile = userData?.profile || null;
    const normalizedProfile = profile
      ? {
          ...profile,
          linkCount: typeof profile.linkCount === "number" ? profile.linkCount : 0
        }
      : null;

    return NextResponse.json({ profile: normalizedProfile });
  } catch (error) {
    console.error("[profile] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/profile
 * Create or update user profile
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, ...profileData } = body as { userId: string } & ProfileFormData;

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    // Validate required fields
    if (!profileData.name || !profileData.currentSchool || !profileData.educationLevel || !profileData.graduationYear) {
      return NextResponse.json(
        { error: "Missing required fields", details: "name, currentSchool, educationLevel, and graduationYear are required" },
        { status: 400 }
      );
    }

    // Validate graduation year
    const currentYear = new Date().getFullYear();
    if (profileData.graduationYear < 1950 || profileData.graduationYear > currentYear + 10) {
      return NextResponse.json(
        { error: "Invalid graduation year", details: "Graduation year must be between 1950 and " + (currentYear + 10) },
        { status: 400 }
      );
    }

    // Get user's email from existing user document
    const userDoc = await adminDb
      .collection("users")
      .doc(userId)
      .get();

    const userData = await purgeIfExpired(userId, userDoc.data());
    const status = userData?.profileStatus || "active";

    if (status === "deleted") {
      return NextResponse.json(
        {
          error: "Profile is queued for deletion. Recover it before making changes.",
          deleted: true,
          recoverUntil: userData?.profileRecoverUntil || null
        },
        { status: 409 }
      );
    }
    const email = userData?.email || userData?.gmailTokens?.email || "";

    // Parse research interests (comma-separated to array)
    const researchInterestsArray = profileData.researchInterests
      .split(",")
      .map(interest => interest.trim())
      .filter(interest => interest.length > 0);

    // Build profile object - omit undefined values for Firestore
    const profile: any = {
      name: profileData.name,
      email: email,
      currentSchool: profileData.currentSchool,
      educationLevel: profileData.educationLevel,
      graduationYear: profileData.graduationYear,
      researchInterests: researchInterestsArray,
      isPublic: profileData.isPublic !== undefined ? profileData.isPublic : true, // Default to public
      userId: userId,
      createdAt: userData?.profile?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      linkCount: typeof userData?.profile?.linkCount === "number" ? userData.profile.linkCount : 0
    };

    // Only include optional fields if they have values (Firestore doesn't allow undefined)
    if (userData?.profile?.profilePictureUrl) {
      profile.profilePictureUrl = userData.profile.profilePictureUrl;
    }
    
    if (profileData.highSchool && profileData.highSchool.trim()) {
      profile.highSchool = profileData.highSchool.trim();
    }
    
    if (profileData.researchDescription && profileData.researchDescription.trim()) {
      profile.researchDescription = profileData.researchDescription.trim();
    }

    // Save profile to user document
    await adminDb
      .collection("users")
      .doc(userId)
      .set(
        { profile },
        { merge: true }
      );

    console.log("[profile] Profile saved for user:", userId);

    return NextResponse.json({ 
      success: true, 
      profile 
    });
  } catch (error) {
    console.error("[profile] POST error:", error);
    return NextResponse.json(
      { error: "Failed to save profile", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/profile
 * Soft-delete a user profile with recovery window
 */
export async function DELETE(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const requesterId = body?.userId as string | undefined;
    const targetUserId = (body?.targetUserId as string | undefined) || requesterId;

    if (!requesterId || !targetUserId) {
      return NextResponse.json(
        { error: "Missing required fields", details: "userId (requester) is required" },
        { status: 400 }
      );
    }

    const requesterDoc = await adminDb.collection("users").doc(requesterId).get();
    const requesterData = requesterDoc.data();
    const requesterEmail =
      requesterData?.profile?.email || requesterData?.email || requesterData?.gmailTokens?.email || null;
    const requesterIsAdmin = isAdminEmail(requesterEmail);

    if (!requesterIsAdmin && requesterId !== targetUserId) {
      return NextResponse.json(
        { error: "You are not authorized to delete this profile" },
        { status: 403 }
      );
    }

    const targetRef = adminDb.collection("users").doc(targetUserId);
    const targetDoc = await targetRef.get();

    if (!targetDoc.exists) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const targetData = await purgeIfExpired(targetUserId, targetDoc.data());
    if (targetData?.profileStatus === "deleted") {
      return NextResponse.json({
        success: true,
        message: "Profile already scheduled for deletion",
        deletedAt: targetData.profileDeletedAt,
        recoverUntil: targetData.profileRecoverUntil
      });
    }

    const profileData = targetData?.profile || null;
    const now = new Date();
    const recoverUntil = addDays(now, RECOVERY_WINDOW_DAYS);

    const postsSnapshot = await adminDb.collection("posts").where("userId", "==", targetUserId).get();
    const userPostsSnapshot = await targetRef.collection("posts").get();
    const archivedPostsRef = targetRef.collection("archivedPosts");

    const operations: ((batch: WriteBatch) => void)[] = [];

    postsSnapshot.docs.forEach((postDoc) => {
      const postData = postDoc.data();
      const archivedRef = archivedPostsRef.doc(postDoc.id);

      operations.push((batch) => batch.set(archivedRef, { ...postData, archivedAt: now.toISOString() }));
      operations.push((batch) => batch.delete(postDoc.ref));
    });

    userPostsSnapshot.docs.forEach((doc) => {
      operations.push((batch) => batch.delete(doc.ref));
    });

    await runBatched(operations);

    await targetRef.set(
      {
        profile: FieldValue.delete(),
        profileBackup: profileData,
        profileStatus: "deleted",
        profileDeletedAt: now.toISOString(),
        profileRecoverUntil: recoverUntil.toISOString(),
        profileDeletedBy: requesterId,
        profileDeletedReason: requesterIsAdmin && requesterId !== targetUserId ? "admin_action" : "self_delete"
      },
      { merge: true }
    );

    console.log("[profile] Profile scheduled for deletion for user:", targetUserId, "by:", requesterId);

    return NextResponse.json({
      success: true,
      message: "Profile deletion scheduled. Data will be permanently removed after the recovery window.",
      recoverUntil: recoverUntil.toISOString()
    });
  } catch (error) {
    console.error("[profile] DELETE error:", error);
    return NextResponse.json(
      {
        error: "Failed to delete profile",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

