"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { Send, ArrowLeft, Search } from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import type { ConversationSummary, Conversation, ConversationMessage } from "@/types/conversation";
import { useTutorial } from "@/hooks/use-tutorial";
import { TutorialOverlay } from "@/components/tutorial/tutorial-overlay";

export default function MessagesPage() {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const { step, completeStep, skipTutorial } = useTutorial(user?.uid);
  const [messagesOverlayDismissed, setMessagesOverlayDismissed] = useState(true);

  // Fetch conversation list
  useEffect(() => {
    const fetchConversations = async () => {
      if (!user) return;

      setLoading(true);
      try {
        const response = await fetch(`/api/conversations?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          console.log("[MessagesPage] Fetched conversations:", data.conversations?.length || 0);
          console.log("[MessagesPage] Conversations:", data.conversations);
          setConversations(data.conversations || []);
          
          // Auto-open conversation if specified in URL
          const conversationId = searchParams.get("conversation");
          if (conversationId && !selectedConversation) {
            console.log("[MessagesPage] Auto-opening conversation:", conversationId);
            loadConversation(conversationId);
          }
        } else {
          console.error("[MessagesPage] Failed to fetch conversations:", await response.text());
        }
      } catch (error) {
        console.error("[MessagesPage] Error fetching conversations:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
    
    // Refresh every 10 seconds
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (step === "messages") {
      setMessagesOverlayDismissed(false);
    } else {
      setMessagesOverlayDismissed(true);
    }
  }, [step]);

  const showMessagesTutorial = step === "messages" && !messagesOverlayDismissed;

  // Load a specific conversation
  const loadConversation = async (conversationId: string) => {
    if (!user) return;

    setLoadingConversation(true);
    try {
      const response = await fetch(`/api/conversations/${conversationId}?userId=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        setSelectedConversation(data.conversation);
        
        // Scroll to bottom
        setTimeout(() => {
          const container = document.getElementById("messages-container");
          if (container) {
            container.scrollTop = container.scrollHeight;
          }
        }, 100);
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

  // Send a message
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
        // Add message optimistically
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
          const container = document.getElementById("messages-container");
          if (container) {
            container.scrollTop = container.scrollHeight;
          }
        }, 100);
      } else {
        throw new Error("Failed to send");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Failed to send",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  // Conversation Thread View
  if (selectedConversation) {
    // Handle self-messaging: if no different user found, use the current user
    let otherUserId = selectedConversation.participants.find(id => id !== user?.uid);
    const isSelfMessaging = !otherUserId || otherUserId === user?.uid;
    
    if (!otherUserId) {
      otherUserId = user?.uid;
    }
    
    const otherUser = otherUserId ? selectedConversation.participantDetails[otherUserId] : null;

    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-lg">
          <div className="max-w-2xl mx-auto px-4 py-3">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedConversation(null)}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              {otherUser && (
                <div className="flex items-center gap-3 flex-1">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={otherUser.profilePictureUrl} alt={otherUser.name} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                      {otherUser.name?.substring(0, 2).toUpperCase() || "??"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold">{otherUser.name}</h2>
                      {isSelfMessaging && (
                        <Badge variant="secondary" className="text-xs">You</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{otherUser.email}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Messages */}
        <div
          id="messages-container"
          className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full"
        >
          {loadingConversation ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedConversation.messages.map((message) => {
                const isMe = message.senderId === user?.uid;
                return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${isMe ? "flex-row-reverse" : ""}`}
                  >
                    {!isMe && (
                      <Avatar className="h-8 w-8 flex-shrink-0">
                        <AvatarImage src={message.senderProfilePicture} />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                          {message.senderName?.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className={`flex flex-col ${isMe ? "items-end" : ""} max-w-[70%]`}>
                      <div
                        className={`px-4 py-2 rounded-2xl ${
                          isMe
                            ? "bg-blue-600 text-white"
                            : "bg-muted"
                        }`}
                      >
                        <p className="text-sm leading-relaxed">{message.message}</p>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 px-2">
                        {formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Message Input */}
        <div className="border-t border-border bg-card/95 backdrop-blur-lg sticky bottom-0">
          <div className="max-w-2xl mx-auto px-4 py-4">
            <div className="flex gap-3">
              <Textarea
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                rows={1}
                className="resize-none min-h-[44px] max-h-[120px]"
              />
              <Button
                size="icon"
                onClick={handleSendMessage}
                disabled={!newMessage.trim() || sending}
                className="flex-shrink-0 h-11 w-11 rounded-full bg-blue-600 hover:bg-blue-700"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Conversation List View
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-lg">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/discover")}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="font-semibold text-lg">Messages</h1>
                <p className="text-xs text-muted-foreground">
                  {conversations.length} {conversations.length === 1 ? 'conversation' : 'conversations'}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="icon" className="rounded-full" asChild>
              <Link href={`/profile/${user?.uid}`}>
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                    {user?.email?.substring(0, 2).toUpperCase() || "ME"}
                  </AvatarFallback>
                </Avatar>
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 py-6 pb-24">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-1/3" />
                      <div className="h-3 bg-muted rounded w-2/3" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mb-4">
                <Send className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
              <p className="text-sm text-muted-foreground text-center max-w-sm mb-6">
                Start a conversation by breaking the ice with someone!
              </p>
              <Button asChild className="bg-blue-600 hover:bg-blue-700">
                <Link href="/discover">
                  <Search className="mr-2 h-4 w-4" />
                  Find Researchers
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {conversations.map((conversation) => {
              const hasUnread = conversation.unreadCount > 0;
              const isSelfConversation = conversation.otherUserId === user?.uid;
              return (
                <Card
                  key={conversation.id}
                  className={`cursor-pointer hover:border-blue-500/50 hover:shadow-md transition-all ${
                    hasUnread ? "border-blue-500/30 bg-blue-500/5" : ""
                  }`}
                  onClick={() => loadConversation(conversation.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12 ring-2 ring-background">
                        <AvatarImage
                          src={conversation.otherUserPicture}
                          alt={conversation.otherUserName}
                        />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                          {conversation.otherUserName?.substring(0, 2).toUpperCase() || "??"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2 truncate">
                            <h3 className={`truncate ${hasUnread ? "font-bold" : "font-semibold"}`}>
                              {conversation.otherUserName}
                            </h3>
                            {isSelfConversation && (
                              <Badge variant="outline" className="text-xs flex-shrink-0">You</Badge>
                            )}
                          </div>
                          {hasUnread && (
                            <Badge className="ml-2 bg-blue-600 flex-shrink-0">
                              {conversation.unreadCount}
                            </Badge>
                          )}
                        </div>
                        <p className={`text-sm truncate ${
                          hasUnread ? "text-foreground font-semibold" : "text-muted-foreground"
                        }`}>
                          {conversation.lastMessage}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(conversation.lastMessageAt), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      {/* Bottom Navigation - Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border sm:hidden z-40">
        <div className="flex justify-around py-3">
          <Link href="/discover" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
            <Search className="h-6 w-6" />
            <span className="text-xs font-medium">Discover</span>
          </Link>
          <Link href="/messages" className="flex flex-col items-center gap-1 text-blue-600">
            <div className="relative">
              <Send className="h-6 w-6" />
              {conversations.some(c => c.unreadCount > 0) && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
              )}
            </div>
            <span className="text-xs font-medium">Messages</span>
          </Link>
          <Link href={`/profile/${user?.uid}`} className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
            <Avatar className="h-6 w-6">
              <AvatarFallback className="text-xs">ME</AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium">Profile</span>
          </Link>
        </div>
      </nav>

      {showMessagesTutorial ? (
        <TutorialOverlay
          stepLabel="Step 4 of 5"
          title="Send your first message"
          description={
            <div className="space-y-3">
              <p>
                Choose a conversation on the left or start a new one to introduce yourself. Mention a shared interest or ask a question to keep the conversation going.
              </p>
              <p className="text-xs text-muted-foreground">
                When you’re ready, we’ll head back to Discover to look at community posts.
              </p>
            </div>
          }
          primaryLabel="Next: Posts"
          onPrimary={() => {
            setMessagesOverlayDismissed(true);
            completeStep("messages");
            router.push("/discover?tab=posts");
          }}
          secondaryLabel="Skip tutorial"
          onSecondary={() => {
            setMessagesOverlayDismissed(true);
            skipTutorial();
          }}
        />
      ) : null}
    </div>
  );
}
