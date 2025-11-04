"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Mail, Send, ArrowLeft } from "lucide-react";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import type { ConversationSummary, Conversation, ConversationMessage } from "@/types/conversation";

export default function MessagesPage() {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);

  // Fetch conversation list
  useEffect(() => {
    const fetchConversations = async () => {
      if (!user) return;

      setLoading(true);
      try {
        const response = await fetch(`/api/conversations?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          setConversations(data.conversations || []);
        }
      } catch (error) {
        console.error("Failed to fetch conversations:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
    
    // Refresh every 10 seconds
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, [user]);

  // Load a specific conversation
  const loadConversation = async (conversationId: string) => {
    if (!user) return;

    setLoadingConversation(true);
    try {
      const response = await fetch(`/api/conversations/${conversationId}?userId=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        setSelectedConversation(data.conversation);
      }
    } catch (error) {
      console.error("Failed to load conversation:", error);
      toast({
        title: "Error",
        description: "Failed to load conversation",
        variant: "destructive"
      });
    } finally {
      setLoadingConversation(false);
    }
  };

  // Send a message in the conversation
  const handleSendMessage = async () => {
    if (!user || !selectedConversation || !newMessage.trim()) return;

    setSending(true);
    try {
      const response = await fetch(`/api/conversations/${selectedConversation.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          message: newMessage
        })
      });

      if (response.ok) {
        // Add message to local state immediately
        const tempMessage: ConversationMessage = {
          id: "temp-" + Date.now(),
          senderId: user.uid,
          senderName: selectedConversation.participantDetails[user.uid]?.name || "You",
          senderProfilePicture: selectedConversation.participantDetails[user.uid]?.profilePictureUrl,
          message: newMessage,
          timestamp: new Date().toISOString()
        };

        setSelectedConversation({
          ...selectedConversation,
          messages: [...selectedConversation.messages, tempMessage]
        });

        setNewMessage("");
        
        // Scroll to bottom
        setTimeout(() => {
          const messagesContainer = document.getElementById("messages-container");
          if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
          }
        }, 100);
      } else {
        const error = await response.json();
        throw new Error(error.details || "Failed to send message");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Failed to send message",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  // View: Conversation List or Thread
  if (selectedConversation) {
    // Conversation Thread View
    const otherUserId = selectedConversation.participants.find(id => id !== user?.uid);
    const otherUser = otherUserId ? selectedConversation.participantDetails[otherUserId] : null;

    return (
      <AppShell>
        <div className="flex flex-col h-[calc(100vh-4rem)]">
          {/* Header */}
          <div className="border-b pb-4 mb-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedConversation(null)}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              {otherUser && (
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={otherUser.profilePictureUrl} alt={otherUser.name} />
                    <AvatarFallback>
                      {otherUser.name.split(" ").map(n => n[0]).join("").toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{otherUser.name}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Messages */}
          <div 
            id="messages-container"
            className="flex-1 overflow-y-auto space-y-4 mb-4"
          >
            {loadingConversation ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              selectedConversation.messages.map((msg) => {
                const isMe = msg.senderId === user?.uid;
                return (
                  <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                    <div className={`flex gap-2 max-w-[70%] ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarImage src={msg.senderProfilePicture} alt={msg.senderName} />
                        <AvatarFallback className="text-xs">
                          {msg.senderName.split(" ").map(n => n[0]).join("").toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                        <div
                          className={`rounded-lg p-3 ${
                            isMe
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground"
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(msg.timestamp), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Message Input */}
          <div className="border-t pt-4">
            <div className="flex gap-2">
              <Textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                rows={3}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
              />
              <Button
                onClick={handleSendMessage}
                disabled={sending || !newMessage.trim()}
                size="icon"
                className="self-end"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  // Conversation List View
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Messages"
          description="Your conversations with other researchers"
        />

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : conversations.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              <Mail className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No conversations yet.</p>
              <p className="mt-2">
                Go to{" "}
                <Button
                  variant="link"
                  className="p-0 h-auto"
                  onClick={() => router.push("/profiles")}
                >
                  Discover People
                </Button>{" "}
                to find researchers and break the ice!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {conversations.map((conversation) => (
              <Card
                key={conversation.id}
                className="cursor-pointer hover:border-primary/50 transition-all"
                onClick={() => loadConversation(conversation.id)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={conversation.otherUserPicture} alt={conversation.otherUserName} />
                      <AvatarFallback>
                        {conversation.otherUserName.split(" ").map(n => n[0]).join("").toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{conversation.otherUserName}</CardTitle>
                        {conversation.unreadCount > 0 && (
                          <Badge variant="default" className="text-xs">
                            {conversation.unreadCount} new
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate mt-1">
                        {conversation.lastMessage}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(conversation.lastMessageAt), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

