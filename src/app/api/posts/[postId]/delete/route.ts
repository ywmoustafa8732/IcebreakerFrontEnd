import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

type RouteContext = {
  params: { postId: string };
};

/**
 * DELETE /api/posts/[postId]/delete
 * Delete a post (only the post owner can delete)
 */
export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { postId } = params;
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    console.log("[posts/delete] Deleting post:", postId, "for user:", userId);

    // Get the post to verify ownership
    const postDoc = await adminDb.collection("posts").doc(postId).get();

    if (!postDoc.exists) {
      console.error("[posts/delete] Post not found:", postId);
      return NextResponse.json(
        { error: "Post not found" },
        { status: 404 }
      );
    }

    const postData = postDoc.data() as FirebaseFirestore.DocumentData | undefined;

    // Verify the user owns this post
    if (!postData || postData.userId !== userId) {
      console.error("[posts/delete] Unauthorized delete attempt by:", userId, "for post owned by:", postData?.userId);
      return NextResponse.json(
        { error: "You can only delete your own posts" },
        { status: 403 }
      );
    }

    const ownerUserId = postData.userId;

    // Delete the post from both global collection and user subcollection (if exists)
    await Promise.all([
      adminDb.collection("posts").doc(postId).delete(),
      ownerUserId
        ? adminDb
            .collection("users")
            .doc(ownerUserId)
            .collection("posts")
            .doc(postId)
            .delete()
            .catch(() => {})
        : Promise.resolve()
    ]);

    console.log("[posts/delete] Post deleted successfully:", postId);

    return NextResponse.json({
      success: true,
      message: "Post deleted successfully"
    });
  } catch (error) {
    console.error("[posts/delete] DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete post", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

