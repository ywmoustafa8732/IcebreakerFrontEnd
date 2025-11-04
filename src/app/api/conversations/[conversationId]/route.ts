import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { Conversation, ConversationMessage } from "@/types/conversation";

type RouteContext = {
  params: { conversationId: string };
};

/**
 * GET /api/conversations/[conversationId]?userId=<userId>
 * Get a specific conversation with all messages
 */
export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const { conversationId } = params;

    if (!userId) {
      return NextResponse.json(
        { error: "Missing userId" },
        { status: 400 }
      );
    }

    const conversationDoc = await adminDb
      .collection("conversations")
      .doc(conversationId)
      .get();

    if (!conversationDoc.exists) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    const conversationData = conversationDoc.data()!;

    // Verify user is a participant
    if (!conversationData.participants.includes(userId)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // Fetch all messages in the conversation
    const messagesSnapshot = await adminDb
      .collection("conversations")
      .doc(conversationId)
      .collection("messages")
      .orderBy("timestamp", "asc")
      .get();

    const messages: ConversationMessage[] = messagesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as ConversationMessage));

    const conversation: Conversation = {
      id: conversationId,
      participants: conversationData.participants,
      participantDetails: conversationData.participantDetails,
      lastMessage: conversationData.lastMessage,
      lastMessageAt: conversationData.lastMessageAt,
      messages
    };

    // Mark conversation as read for this user
    await adminDb
      .collection("conversations")
      .doc(conversationId)
      .update({
        [`unreadCount.${userId}`]: 0
      });

    return NextResponse.json({ conversation });
  } catch (error) {
    console.error("[conversations/id] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversation", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/conversations/[conversationId]
 * Send a message in an existing conversation
 */
export async function POST(
  request: Request,
  { params }: RouteContext
) {
  try {
    const body = await request.json();
    const { userId, message } = body;
    const { conversationId } = params;

    if (!userId || !message) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const conversationDoc = await adminDb
      .collection("conversations")
      .doc(conversationId)
      .get();

    if (!conversationDoc.exists) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    const conversationData = conversationDoc.data()!;

    // Verify user is a participant
    if (!conversationData.participants.includes(userId)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    // Get sender details
    const senderDetails = conversationData.participantDetails[userId];

    // Add message to conversation
    const messageDoc: Omit<ConversationMessage, "id"> = {
      senderId: userId,
      senderName: senderDetails.name,
      senderProfilePicture: senderDetails.profilePictureUrl,
      message: message.trim(),
      timestamp: new Date().toISOString()
    };

    const messageRef = await adminDb
      .collection("conversations")
      .doc(conversationId)
      .collection("messages")
      .add(messageDoc);

    // Update conversation metadata
    const otherUserId = conversationData.participants.find((id: string) => id !== userId);
    
    await adminDb
      .collection("conversations")
      .doc(conversationId)
      .update({
        lastMessage: message.substring(0, 100),
        lastMessageAt: new Date().toISOString(),
        [`unreadCount.${otherUserId}`]: (conversationData.unreadCount?.[otherUserId] || 0) + 1
      });

    console.log("[conversations] Message sent in conversation:", conversationId);

    return NextResponse.json({
      success: true,
      messageId: messageRef.id
    });
  } catch (error) {
    console.error("[conversations/id] POST error:", error);
    return NextResponse.json(
      { error: "Failed to send message", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

