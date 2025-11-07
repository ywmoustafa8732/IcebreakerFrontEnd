import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

type RouteContext = {
  params: { postId: string };
};

/**
 * POST /api/posts/[postId]/like
 * Toggle like on a post
 */
export async function POST(
  request: Request,
  { params }: RouteContext
) {
  try {
    const body = await request.json();
    const { userId } = body;
    const { postId } = params;

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    const postRef = adminDb.collection("posts").doc(postId);
    const postDoc = await postRef.get();

    if (!postDoc.exists) {
      return NextResponse.json(
        { error: "Post not found" },
        { status: 404 }
      );
    }

    const postData = postDoc.data()!;
    const likedBy = postData.likedBy || [];
    const hasLiked = likedBy.includes(userId);

    const ownerUserId = postData.userId;
    const userPostRef = ownerUserId
      ? adminDb.collection("users").doc(ownerUserId).collection("posts").doc(postId)
      : null;

    if (hasLiked) {
      // Unlike
      const updatedLikes = Math.max(0, (postData.likes || 0) - 1);
      const updatedLikedBy = likedBy.filter((id: string) => id !== userId);

      await postRef.update({
        likedBy: updatedLikedBy,
        likes: updatedLikes
      });

      if (userPostRef) {
        await userPostRef.update({
          likedBy: updatedLikedBy,
          likes: updatedLikes
        }).catch(() => {});
      }

      return NextResponse.json({ liked: false, likes: updatedLikes });
    } else {
      // Like
      const updatedLikes = (postData.likes || 0) + 1;
      const updatedLikedBy = [...likedBy, userId];

      await postRef.update({
        likedBy: updatedLikedBy,
        likes: updatedLikes
      });

      if (userPostRef) {
        await userPostRef.update({
          likedBy: updatedLikedBy,
          likes: updatedLikes
        }).catch(() => {});
      }

      return NextResponse.json({ liked: true, likes: updatedLikes });
    }
  } catch (error) {
    console.error("[posts/like] POST error:", error);
    return NextResponse.json(
      { error: "Failed to toggle like", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

