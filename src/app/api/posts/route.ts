import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { Post } from "@/types/post";

/**
 * GET /api/posts?userId=<userId>
 * Get all posts for a user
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

    console.log("[posts] Fetching posts for userId:", userId);

    // First, try to read from the user's subcollection (new structure)
    const userPostsRef = adminDb
      .collection("users")
      .doc(userId)
      .collection("posts");

    let postsSnapshot = await userPostsRef
      .orderBy("timestamp", "desc")
      .limit(50)
      .get();

    // Backwards compatibility: if no posts found, fall back to legacy top-level collection
    if (postsSnapshot.empty) {
      console.log("[posts] No posts found in user subcollection; falling back to legacy collection.");
      postsSnapshot = await adminDb
        .collection("posts")
        .where("userId", "==", userId)
        .orderBy("timestamp", "desc")
        .limit(50)
        .get();
    }

    console.log("[posts] Query returned", postsSnapshot.size, "posts");

    const posts: Post[] = postsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Post));

    console.log("[posts] Returning posts:", posts.length);

    return NextResponse.json({ posts });
  } catch (error) {
    console.error("[posts] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch posts", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/posts
 * Create a new post
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, content, imageUrl } = body;

    console.log("[posts] Creating post for user:", userId, "with content length:", content?.length);

    if (!userId || !content) {
      console.error("[posts] Missing required fields:", { userId: !!userId, content: !!content });
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get user profile for name and picture
    const userDoc = await adminDb.collection("users").doc(userId).get();
    if (!userDoc.exists) {
      console.error("[posts] User not found:", userId);
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const userProfile = userDoc.data()?.profile;
    
    if (!userProfile) {
      console.error("[posts] User profile not found for user:", userId);
      return NextResponse.json(
        { error: "User profile not found. Please create your profile first." },
        { status: 404 }
      );
    }
    
    console.log("[posts] User profile loaded:", { name: userProfile.name, email: userProfile.email });

    const timestamp = new Date().toISOString();

    const postData = {
      userId,
      userName: userProfile?.name || "Anonymous",
      userProfilePicture: userProfile?.profilePictureUrl,
      content: content.trim(),
      imageUrl: imageUrl || null,
      timestamp,
      likes: 0,
      likedBy: [],
      comments: []
    };

    const postRef = await adminDb.collection("posts").add(postData);

    // Mirror the post under the user's profile for quick lookup
    await adminDb
      .collection("users")
      .doc(userId)
      .collection("posts")
      .doc(postRef.id)
      .set(postData);

    console.log("[posts] Created post:", postRef.id);

    return NextResponse.json({
      success: true,
      postId: postRef.id,
      post: { id: postRef.id, ...postData }
    });
  } catch (error) {
    console.error("[posts] POST error:", error);
    return NextResponse.json(
      { error: "Failed to create post", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

