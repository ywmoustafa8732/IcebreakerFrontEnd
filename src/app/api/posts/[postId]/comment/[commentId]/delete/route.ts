import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

type RouteContext = {
  params: { postId: string; commentId: string };
};

/**
 * DELETE /api/posts/[postId]/comment/[commentId]/delete
 * Remove a comment from a post (comment owner can delete)
 */
export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { postId, commentId } = params;
    const { userId } = await request.json();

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

    const postData = postDoc.data();
    const comments = postData?.comments || [];
    const comment = comments.find((entry: any) => entry.id === commentId);

    if (!comment) {
      return NextResponse.json(
        { error: "Comment not found" },
        { status: 404 }
      );
    }

    if (comment.userId !== userId) {
      return NextResponse.json(
        { error: "You can only delete your own comments" },
        { status: 403 }
      );
    }

    const updatedComments = comments.filter((entry: any) => entry.id !== commentId);

    await postRef.update({ comments: updatedComments });

    const ownerUserId = postData?.userId;
    if (ownerUserId) {
      await adminDb
        .collection("users")
        .doc(ownerUserId)
        .collection("posts")
        .doc(postId)
        .update({ comments: updatedComments })
        .catch(() => {});
    }

    console.log("[posts/comment/delete] Removed comment", commentId, "from post", postId, "by", userId);

    return NextResponse.json({
      success: true,
      message: "Comment deleted successfully"
    });
  } catch (error) {
    console.error("[posts/comment/delete] DELETE error:", error);
    return NextResponse.json(
      {
        error: "Failed to delete comment",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";

type RouteContext = {
  params: { postId: string; commentId: string };
};

/**
 * DELETE /api/posts/[postId]/comment/[commentId]/delete
 * Remove a comment from a post (comment owner or admin can delete)
 */
export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { postId, commentId } = params;
    const { userId } = await request.json();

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

    const postData = postDoc.data();
    const comments = postData?.comments || [];
    const comment = comments.find((entry: any) => entry.id === commentId);

    if (!comment) {
      return NextResponse.json(
        { error: "Comment not found" },
        { status: 404 }
      );
    }

    const isCommentOwner = comment.userId === userId;
    if (!isCommentOwner) {
      return NextResponse.json(
        { error: "You can only delete your own comments" },
        { status: 403 }
      );
    }

    const updatedComments = comments.filter((entry: any) => entry.id !== commentId);

    await postRef.update({ comments: updatedComments });

    const ownerUserId = postData?.userId;
    if (ownerUserId) {
      await adminDb
        .collection("users")
        .doc(ownerUserId)
        .collection("posts")
        .doc(postId)
        .update({ comments: updatedComments })
        .catch(() => {});
    }

    console.log("[posts/comment/delete] Removed comment", commentId, "from post", postId, "by", userId);

    return NextResponse.json({
      success: true,
      message: "Comment deleted successfully"
    });
  } catch (error) {
    console.error("[posts/comment/delete] DELETE error:", error);
    return NextResponse.json(
      {
        error: "Failed to delete comment",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}


