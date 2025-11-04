"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, Mail } from "lucide-react";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import type { UserProfile } from "@/types/profile";

const EDUCATION_LABELS = {
  high_school: "High School",
  undergraduate: "Undergraduate",
  graduate: "Graduate Student",
  postdoc: "Postdoctoral Researcher",
  other: "Other"
};

export default function ProfilesPage() {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInterest, setSelectedInterest] = useState("");
  const [allInterests, setAllInterests] = useState<string[]>([]);
  const [messagingUser, setMessagingUser] = useState<UserProfile | null>(null);
  const [messageSubject, setMessageSubject] = useState("");
  const [messageBody, setMessageBody] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);

  // Fetch profiles
  useEffect(() => {
    const fetchProfiles = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery) params.set("search", searchQuery);
        if (selectedInterest) params.set("researchInterest", selectedInterest);

        const response = await fetch(`/api/profiles?${params.toString()}`);
        if (response.ok) {
          const data = await response.json();
          setProfiles(data.profiles || []);
          
          // Extract all unique research interests
          const interests = new Set<string>();
          data.profiles?.forEach((profile: UserProfile) => {
            profile.researchInterests.forEach(interest => interests.add(interest));
          });
          setAllInterests(Array.from(interests).sort());
        }
      } catch (error) {
        console.error("Failed to fetch profiles:", error);
        toast({
          title: "Error",
          description: "Failed to load profiles",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfiles();
  }, [searchQuery, selectedInterest]);

  const handleBreakTheIce = (profile: UserProfile) => {
    setMessagingUser(profile);
    setMessageSubject(`Research Collaboration: ${profile.researchInterests[0] || "General"}`);
    setMessageBody("");
  };

  const handleSendMessage = async () => {
    if (!user || !messagingUser) return;

    if (!messageBody.trim()) {
      toast({
        title: "Message required",
        description: "Please enter a message",
        variant: "destructive"
      });
      return;
    }

    setSendingMessage(true);

    try {
      // Start a conversation (or use existing one)
      const response = await fetch("/api/conversations/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          otherUserId: messagingUser.userId,
          initialMessage: messageBody
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Message sent!",
          description: `Your message has been sent to ${messagingUser.name}`,
        });
        setMessagingUser(null);
        setMessageSubject("");
        setMessageBody("");
        
        // Redirect to messages page to see the conversation
        window.location.href = "/messages";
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
      setSendingMessage(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Discover Researchers"
          description="Connect with other researchers and students in your field"
        />

        {/* Search and Filters */}
        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, school, or interests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Research Interest Filter */}
          {allInterests.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={selectedInterest === "" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedInterest("")}
              >
                All
              </Button>
              {allInterests.slice(0, 10).map((interest) => (
                <Button
                  key={interest}
                  variant={selectedInterest === interest ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedInterest(interest)}
                >
                  {interest}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Profiles Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : profiles.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No profiles found. Try adjusting your search criteria.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {profiles.map((profile) => (
              <Card key={profile.userId} className="hover:border-primary/50 transition-all">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={profile.profilePictureUrl} alt={profile.name} />
                      <AvatarFallback>
                        {profile.name.split(" ").map(n => n[0]).join("").toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg truncate">{profile.name}</CardTitle>
                      <CardDescription className="text-sm">
                        {EDUCATION_LABELS[profile.educationLevel]}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{profile.currentSchool}</p>
                    <p className="text-xs text-muted-foreground">
                      Class of {profile.graduationYear}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Research Interests</p>
                    <div className="flex flex-wrap gap-1">
                      {profile.researchInterests.slice(0, 3).map((interest) => (
                        <Badge key={interest} variant="secondary" className="text-xs">
                          {interest}
                        </Badge>
                      ))}
                      {profile.researchInterests.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{profile.researchInterests.length - 3} more
                        </Badge>
                      )}
                    </div>
                  </div>

                  {profile.researchDescription && (
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {profile.researchDescription}
                    </p>
                  )}

                  {user?.uid !== profile.userId && (
                    <Button
                      className="w-full mt-4"
                      variant="outline"
                      onClick={() => handleBreakTheIce(profile)}
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Break the Ice
                    </Button>
                  )}

                  {user?.uid === profile.userId && (
                    <Badge className="w-full justify-center" variant="outline">
                      Your Profile
                    </Badge>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Message Modal/Dialog */}
        {messagingUser && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-lg">
              <CardHeader>
                <CardTitle>Break the Ice with {messagingUser.name}</CardTitle>
                <CardDescription>
                  Send a message to connect and collaborate
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={messageSubject}
                    onChange={(e) => setMessageSubject(e.target.value)}
                    placeholder="Research Collaboration"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    placeholder={`Hi ${messagingUser.name},\n\nI came across your profile and noticed we share similar research interests in ${messagingUser.researchInterests[0]}...\n\nBest regards`}
                    rows={8}
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={handleSendMessage}
                    disabled={sendingMessage}
                    className="flex-1"
                  >
                    {sendingMessage ? "Sending..." : "Send Message"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setMessagingUser(null)}
                    disabled={sendingMessage}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  );
}

