/**
 * Conversation/Thread Types for messaging
 */

export interface ConversationMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderProfilePicture?: string;
  message: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  participants: string[]; // Array of user IDs
  participantDetails: {
    [userId: string]: {
      name: string;
      profilePictureUrl?: string;
      email?: string;
    };
  };
  lastMessage: string;
  lastMessageAt: string;
  unreadCount?: number; // For current user
  messages: ConversationMessage[];
}

export interface ConversationSummary {
  id: string;
  otherUserId: string;
  otherUserName: string;
  otherUserPicture?: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

