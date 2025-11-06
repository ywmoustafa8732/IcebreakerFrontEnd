"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { AppShell } from "@/components/core/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
        throw new Error("Failed to send message");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Failed to send message",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
        </div>
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-lg font-medium">Profile not found</p>
            <Button className="mt-4" onClick={() => router.back()}>
              Go Back
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Discover
        </Button>

        {/* Profile Preview */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={profile.profilePictureUrl} alt={profile.name} />
                <AvatarFallback>
                  {profile.name?.substring(0, 2).toUpperCase() || "??"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <CardTitle className="text-2xl">{profile.name}</CardTitle>
                <p className="text-muted-foreground mt-1">{profile.email}</p>
                <div className="flex gap-2 mt-2">
                  {profile.school && (
                    <Badge variant="secondary">{profile.school}</Badge>
                  )}
                  {profile.educationLevel && (
                    <Badge variant="outline">{profile.educationLevel}</Badge>
                  )}
                </div>
              </div>
            </div>
          </CardHeader>

          {(profile.researchInterests || profile.researchDescription) && (
            <CardContent className="space-y-4">
              {profile.researchInterests && profile.researchInterests.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2">Research Interests</p>
                  <div className="flex flex-wrap gap-2">
                    {profile.researchInterests.map((interest, idx) => (
                      <Badge key={idx} variant="outline">
                        {interest}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {profile.researchDescription && (
                <div>
                  <p className="text-sm font-medium mb-2">About</p>
                  <p className="text-sm text-muted-foreground">
                    {profile.researchDescription}
                  </p>
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {/* Message Composer */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Break the Ice
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Your Message
              </label>
              <Textarea
                placeholder="Introduce yourself and why you'd like to connect..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={6}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground mt-2">
                Tip: Mention shared interests or ask an engaging question!
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSendMessage}
                disabled={!message.trim() || sending}
                className="flex-1"
              >
                {sending ? "Sending..." : "Send Message"}
              </Button>
              <Button
                variant="outline"
                onClick={() => router.back()}
                disabled={sending}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

