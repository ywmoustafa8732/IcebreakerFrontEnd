"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import type { UserProfile } from "@/types/profile";

type ConnectPageProps = {
  params: { userId: string };
};

export default function ConnectPage({ params }: ConnectPageProps) {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;

      setLoading(true);
      try {
        const response = await fetch(`/api/profile?userId=${params.userId}`);
        if (response.ok) {
          const data = await response.json();
          setProfile(data.profile);
        }
      } catch (error) {
        console.error("Failed to fetch profile:", error);
        toast({
          title: "Error",
          description: "Failed to load profile",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user, params.userId, toast]);

  const handleSendMessage = async () => {
    if (!user || !message.trim()) return;

    setSending(true);
    try {
      const response = await fetch("/api/conversations/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          otherUserId: params.userId,
          initialMessage: message
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Message sent!",
          description: "Your ice breaker message has been sent"
        });
        router.push(`/messages?conversation=${data.conversationId}`);
      } else {
        const errorData = await response.json();
        console.error("Failed to send message:", errorData);
        throw new Error(errorData.error || "Failed to send message");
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="py-12 text-center">
            <p className="text-lg font-medium mb-4">Profile not found</p>
            <Button onClick={() => router.push("/discover")}>
              Back to Discover
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-lg">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/discover")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="font-semibold">{profile.name}</h1>
              <p className="text-xs text-muted-foreground">Break the Ice</p>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 py-6 pb-24">
        {/* Profile Card */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center mb-6">
              <Avatar className="h-24 w-24 mb-4 ring-4 ring-background shadow-lg">
                <AvatarImage src={profile.profilePictureUrl} alt={profile.name} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-2xl">
                  {profile.name?.substring(0, 2).toUpperCase() || "??"}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-2xl font-bold mb-1">{profile.name}</h2>
              <p className="text-muted-foreground mb-3">{profile.email}</p>
              <div className="flex flex-wrap gap-2 justify-center mb-4">
                {profile.currentSchool && (
                  <Badge variant="secondary">{profile.currentSchool}</Badge>
                )}
                {profile.educationLevel && (
                  <Badge variant="outline">{profile.educationLevel}</Badge>
                )}
                {profile.graduationYear && (
                  <Badge variant="outline">Class of {profile.graduationYear}</Badge>
                )}
              </div>
            </div>

            {profile.researchDescription && (
              <div className="mb-6">
                <h3 className="font-semibold mb-2">About</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {profile.researchDescription}
                </p>
              </div>
            )}

            {profile.researchInterests && profile.researchInterests.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3">Research Interests</h3>
                <div className="flex flex-wrap gap-2">
                  {profile.researchInterests.map((interest, idx) => (
                    <Badge key={idx} variant="secondary" className="text-sm">
                      #{interest.toLowerCase().replace(/\s+/g, '')}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Message Composer */}
        <Card>
          <CardContent className="p-6 space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Send a Message</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Introduce yourself and start a conversation with {profile.name?.split(' ')[0]}
              </p>
            </div>

            <Textarea
              placeholder={`Hi ${profile.name?.split(' ')[0]}, I noticed we share similar research interests...`}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              className="resize-none"
            />

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{message.length} characters</span>
              <span>Tip: Mention shared interests!</span>
            </div>

            <Button
              onClick={handleSendMessage}
              disabled={!message.trim() || sending}
              className="w-full"
              size="lg"
            >
              <Send className="mr-2 h-4 w-4" />
              {sending ? "Sending..." : "Send Message"}
            </Button>
          </CardContent>
        </Card>
      </main>

      {/* Mobile Bottom Padding */}
      <div className="h-20 sm:hidden" />
    </div>
  );
}
