import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { UserProfile, ProfileFormData, EducationLevel } from "@/types/profile";

/**
 * GET /api/profile?userId=<userId>
 * Fetch user profile
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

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

    const userData = userDoc.data();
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

    const userData = userDoc.data();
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

