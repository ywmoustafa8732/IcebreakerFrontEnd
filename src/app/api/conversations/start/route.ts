import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

/**
 * POST /api/conversations/start
 * Start a new conversation between two users
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, otherUserId, initialMessage } = body;

    if (!userId || !otherUserId || !initialMessage) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Allow self-messaging for testing purposes
    console.log("[conversations/start] Starting conversation between:", userId, "and", otherUserId);
    if (userId === otherUserId) {
      console.log("[conversations/start] Self-messaging enabled for testing");
    }

    // Check if conversation already exists between these users
    const existingConversations = await adminDb
      .collection("conversations")
      .where("participants", "array-contains", userId)
      .get();

    let existingConversationId: string | null = null;

    for (const doc of existingConversations.docs) {
      const data = doc.data();
      if (data.participants.includes(otherUserId)) {
        existingConversationId = doc.id;
        break;
      }
    }

    // If conversation exists, add message to it
    if (existingConversationId) {
      console.log("[conversations/start] Using existing conversation:", existingConversationId);
      
      const conversationDoc = await adminDb
        .collection("conversations")
        .doc(existingConversationId)
        .get();
      
      const conversationData = conversationDoc.data()!;
      const senderDetails = conversationData.participantDetails[userId];

      // Add message
      await adminDb
        .collection("conversations")
        .doc(existingConversationId)
        .collection("messages")
        .add({
          senderId: userId,
          senderName: senderDetails.name,
          senderProfilePicture: senderDetails.profilePictureUrl,
          message: initialMessage.trim(),
          timestamp: new Date().toISOString()
        });

      // Update conversation metadata
      await adminDb
        .collection("conversations")
        .doc(existingConversationId)
        .update({
          lastMessage: initialMessage.substring(0, 100),
          lastMessageAt: new Date().toISOString(),
          [`unreadCount.${otherUserId}`]: (conversationData.unreadCount?.[otherUserId] || 0) + 1
        });

      return NextResponse.json({
        success: true,
        conversationId: existingConversationId,
        isNew: false
      });
    }

    // Get both users' profiles
    const [userDoc, otherUserDoc] = await Promise.all([
      adminDb.collection("users").doc(userId).get(),
      adminDb.collection("users").doc(otherUserId).get()
    ]);

    if (!userDoc.exists || !otherUserDoc.exists) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    const userProfile = userDoc.data()?.profile;
    const otherUserProfile = otherUserDoc.data()?.profile;

    if (!userProfile || !otherUserProfile) {
      return NextResponse.json(
        { error: "User profile not found" },
        { status: 404 }
      );
    }

    // Create new conversation
    const conversationData = {
      participants: [userId, otherUserId],
      participantDetails: {
        [userId]: {
          name: userProfile.name,
          profilePictureUrl: userProfile.profilePictureUrl || null,
          email: userProfile.email
        },
        [otherUserId]: {
          name: otherUserProfile.name,
          profilePictureUrl: otherUserProfile.profilePictureUrl || null,
          email: otherUserProfile.email
        }
      },
      lastMessage: initialMessage.substring(0, 100),
      lastMessageAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      unreadCount: {
        [userId]: 0,
        [otherUserId]: 1
      }
    };

    console.log("[conversations/start] Creating new conversation:", {
      participants: conversationData.participants,
      lastMessage: conversationData.lastMessage,
      participantNames: {
        [userId]: userProfile.name,
        [otherUserId]: otherUserProfile.name
      }
    });

    const conversationRef = await adminDb.collection("conversations").add(conversationData);

    // Add initial message
    const messageData = {
      senderId: userId,
      senderName: userProfile.name,
      senderProfilePicture: userProfile.profilePictureUrl || null,
      message: initialMessage.trim(),
      timestamp: new Date().toISOString()
    };

    await adminDb
      .collection("conversations")
      .doc(conversationRef.id)
      .collection("messages")
      .add(messageData);

    console.log("[conversations/start] New conversation created:", conversationRef.id, "with message");

    return NextResponse.json({
      success: true,
      conversationId: conversationRef.id,
      isNew: true
    });
  } catch (error) {
    console.error("[conversations/start] POST error:", error);
    return NextResponse.json(
      { error: "Failed to start conversation", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

