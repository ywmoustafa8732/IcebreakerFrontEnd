import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { Conversation, ConversationSummary } from "@/types/conversation";

/**
 * GET /api/conversations?userId=<userId>
 * Get all conversations for a user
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

    // Query conversations where user is a participant
    const snapshot = await adminDb
      .collection("conversations")
      .where("participants", "array-contains", userId)
      .get();

    if (snapshot.empty) {
      return NextResponse.json({ conversations: [] });
    }

    const conversations: ConversationSummary[] = [];

    for (const doc of snapshot.docs) {
      const data = doc.data();
      
      // Get the other participant's ID
      const otherUserId = data.participants.find((id: string) => id !== userId);
      
      if (!otherUserId) continue;

      const otherUserDetails = data.participantDetails?.[otherUserId];

      conversations.push({
        id: doc.id,
        otherUserId,
        otherUserName: otherUserDetails?.name || "Unknown User",
        otherUserPicture: otherUserDetails?.profilePictureUrl,
        lastMessage: data.lastMessage || "",
        lastMessageAt: data.lastMessageAt || data.createdAt,
        unreadCount: data.unreadCount?.[userId] || 0
      });
    }

    // Sort by most recent
    conversations.sort((a, b) => 
      new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error("[conversations] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversations", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

