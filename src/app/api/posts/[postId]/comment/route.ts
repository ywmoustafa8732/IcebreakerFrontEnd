import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { PostComment } from "@/types/post";

type RouteContext = {
  params: { postId: string };
};

/**
 * POST /api/posts/[postId]/comment
 * Add a comment to a post
 */
export async function POST(
  request: Request,
  { params }: RouteContext
) {
  try {
    const body = await request.json();
    const { userId, content } = body;
    const { postId } = params;

    if (!userId || !content) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get user profile for name and picture
    const userDoc = await adminDb.collection("users").doc(userId).get();
    if (!userDoc.exists) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const userProfile = userDoc.data()?.profile;

    const postRef = adminDb.collection("posts").doc(postId);
    const postDoc = await postRef.get();

    if (!postDoc.exists) {
      return NextResponse.json(
        { error: "Post not found" },
        { status: 404 }
      );
    }

    const postData = postDoc.data()!;
    const comments = postData.comments || [];

    const newComment: PostComment = {
      id: `comment-${Date.now()}`,
      userId,
      userName: userProfile?.name || "Anonymous",
      userProfilePicture: userProfile?.profilePictureUrl,
      content: content.trim(),
      timestamp: new Date().toISOString()
    };

    const updatedComments = [...comments, newComment];

    await postRef.update({
      comments: updatedComments
    });

    const ownerUserId = postData.userId;
    if (ownerUserId) {
      const userPostRef = adminDb
        .collection("users")
        .doc(ownerUserId)
        .collection("posts")
        .doc(postId);

      await userPostRef.update({
        comments: updatedComments
      }).catch(() => {});
    }

    console.log("[posts/comment] Added comment to post:", postId);

    return NextResponse.json({
      success: true,
      comment: newComment
    });
  } catch (error) {
    console.error("[posts/comment] POST error:", error);
    return NextResponse.json(
      { error: "Failed to add comment", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

