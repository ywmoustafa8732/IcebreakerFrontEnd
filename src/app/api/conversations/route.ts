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

    console.log("[conversations] Fetching conversations for user:", userId);

    // Query conversations where user is a participant
    const snapshot = await adminDb
      .collection("conversations")
      .where("participants", "array-contains", userId)
      .get();

    console.log("[conversations] Found", snapshot.size, "conversations");

    if (snapshot.empty) {
      return NextResponse.json({ conversations: [] });
    }

    const conversations: ConversationSummary[] = [];

    for (const doc of snapshot.docs) {
      const data = doc.data();
      
      console.log("[conversations] Processing conversation:", doc.id, {
        participants: data.participants,
        lastMessage: data.lastMessage?.substring(0, 50),
        unreadCount: data.unreadCount
      });
      
      // Get the other participant's ID
      // For self-messaging, this will be the same as userId
      let otherUserId = data.participants.find((id: string) => id !== userId);
      
      // Handle self-messaging (both participants are the same)
      if (!otherUserId) {
        console.log("[conversations] Self-messaging detected for conversation:", doc.id);
        otherUserId = userId; // Use the same user ID for self-messaging
      }

      const otherUserDetails = data.participantDetails?.[otherUserId];

      if (!otherUserDetails) {
        console.log("[conversations] No details found for user:", otherUserId);
        continue;
      }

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

    // Sort by most recent first
    conversations.sort((a, b) => 
      new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    );

    console.log("[conversations] Returning", conversations.length, "conversations");

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error("[conversations] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversations", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

