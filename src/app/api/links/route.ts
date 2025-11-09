import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

interface LinkDocument {
  members: string[];
  memberDetails?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
}

function sanitizeProfile(profile: any, userId: string) {
  if (!profile) {
    return {
      userId,
      name: "Unknown user",
      profilePictureUrl: null,
      currentSchool: null,
      educationLevel: null,
      researchInterests: []
    };
  }

  return {
    userId,
    name: profile.name ?? "Unknown user",
    profilePictureUrl: profile.profilePictureUrl ?? null,
    currentSchool: profile.currentSchool ?? null,
    educationLevel: profile.educationLevel ?? null,
    researchInterests: Array.isArray(profile.researchInterests) ? profile.researchInterests : []
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const linksSnapshot = await adminDb
      .collection("links")
      .where("members", "array-contains", userId)
      .get();

    const links = linksSnapshot.docs.map((doc) => {
      const data = doc.data() as LinkDocument;
      const members = data.members || [];
      const otherUserId = members.find((id) => id !== userId) ?? userId;
      const memberDetails = data.memberDetails ?? {};
      const otherProfile = sanitizeProfile(memberDetails[otherUserId], otherUserId);

      return {
        id: doc.id,
        createdAt: data.createdAt ?? null,
        updatedAt: data.updatedAt ?? null,
        members,
        otherUser: otherProfile
      };
    });

    return NextResponse.json({ links, total: links.length });
  } catch (error) {
    console.error("[links] GET error:", error);
    return NextResponse.json(
      {
        error: "Failed to load links",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
