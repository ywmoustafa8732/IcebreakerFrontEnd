import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { Post } from "@/types/post";

/**
 * GET /api/posts/feed
 * Get all posts from all users (global feed, sorted by newest first)
 */
export async function GET(request: Request) {
  try {
    console.log("[posts/feed] Fetching global feed");

    const postsSnapshot = await adminDb
      .collection("posts")
      .orderBy("timestamp", "desc")
      .limit(100)
      .get();

    console.log("[posts/feed] Found", postsSnapshot.size, "posts");

    const posts: Post[] = postsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Post));

    return NextResponse.json({ posts });
  } catch (error) {
    console.error("[posts/feed] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch feed", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
