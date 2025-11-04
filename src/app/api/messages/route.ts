import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import type { Message } from "@/types/profile";

/**
 * GET /api/messages?userId=<userId>
 * Get messages for a user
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

    // Fetch messages where user is the receiver
    const snapshot = await adminDb
      .collection("messages")
      .where("receiverId", "==", userId)
      .orderBy("timestamp", "desc")
      .limit(50)
      .get();

    const messages: Message[] = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Message));

    return NextResponse.json({ messages });
  } catch (error) {
    console.error("[messages] GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch messages", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/messages
 * Send a message (Break the Ice)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { senderId, receiverId, subject, message } = body;

    if (!senderId || !receiverId || !subject || !message) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get sender's profile for name and picture
    const senderDoc = await adminDb
      .collection("users")
      .doc(senderId)
      .get();

    if (!senderDoc.exists) {
      return NextResponse.json(
        { error: "Sender not found" },
        { status: 404 }
      );
    }

    const senderData = senderDoc.data();
    const senderProfile = senderData?.profile;

    if (!senderProfile) {
      return NextResponse.json(
        { error: "Sender profile not found" },
        { status: 404 }
      );
    }

    // Create message document
    const messageDoc: Omit<Message, "id"> = {
      senderId,
      senderName: senderProfile.name,
      senderProfilePicture: senderProfile.profilePictureUrl,
      receiverId,
      subject,
      message,
      timestamp: new Date().toISOString(),
      read: false
    };

    const docRef = await adminDb.collection("messages").add(messageDoc);

    console.log("[messages] Message sent from", senderId, "to", receiverId);

    return NextResponse.json({
      success: true,
      messageId: docRef.id
    });
  } catch (error) {
    console.error("[messages] POST error:", error);
    return NextResponse.json(
      { error: "Failed to send message", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

