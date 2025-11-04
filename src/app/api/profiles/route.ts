import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { UserProfile } from "@/types/profile";

/**
 * GET /api/profiles?search=<query>&researchInterest=<interest>&limit=<limit>
 * Search and browse public user profiles
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const searchQuery = searchParams.get("search") || "";
    const researchInterest = searchParams.get("researchInterest") || "";
    const limit = parseInt(searchParams.get("limit") || "20");

    console.log("[profiles] Searching profiles:", { searchQuery, researchInterest, limit });

    // Query all users with public profiles
    let query = adminDb.collection("users");

    // Fetch all users (we'll filter in memory since Firestore has limited query capabilities)
    const snapshot = await query.limit(1000).get();

    const allProfiles: UserProfile[] = [];

    snapshot.docs.forEach(doc => {
      const userData = doc.data();
      const profile = userData?.profile;

      if (profile && profile.isPublic) {
        allProfiles.push({
          ...profile,
          userId: doc.id,
        });
      }
    });

    // Filter profiles based on search criteria
    let filteredProfiles = allProfiles;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filteredProfiles = filteredProfiles.filter(profile => {
        return (
          profile.name.toLowerCase().includes(query) ||
          profile.currentSchool.toLowerCase().includes(query) ||
          profile.researchInterests.some(interest => interest.toLowerCase().includes(query)) ||
          (profile.researchDescription && profile.researchDescription.toLowerCase().includes(query))
        );
      });
    }

    if (researchInterest) {
      const interest = researchInterest.toLowerCase();
      filteredProfiles = filteredProfiles.filter(profile => {
        return profile.researchInterests.some(i => i.toLowerCase().includes(interest));
      });
    }

    // Sort by most recent
    filteredProfiles.sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );

    // Apply limit
    const limitedProfiles = filteredProfiles.slice(0, limit);

    console.log("[profiles] Found", limitedProfiles.length, "public profiles");

    return NextResponse.json({ 
      profiles: limitedProfiles,
      total: filteredProfiles.length 
    });
  } catch (error) {
    console.error("[profiles] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch profiles", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

