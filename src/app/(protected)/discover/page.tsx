"use client";

import { useState, useEffect } from "react";
import { Search, Heart, MessageCircle, Bookmark, ArrowLeft, Send, Filter } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import type { UserProfile } from "@/types/profile";

export default function DiscoverPage() {
  const { user, signOut } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedInterest, setSelectedInterest] = useState("");
  
  const [messageDialogProfile, setMessageDialogProfile] = useState<UserProfile | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const fetchProfiles = async () => {
      if (!user) return;

      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery) params.append("search", searchQuery);
        if (selectedInterest) params.append("researchInterest", selectedInterest);

        const response = await fetch(`/api/profiles?${params.toString()}`);
        if (response.ok) {
          const data = await response.json();
          setProfiles(data.profiles || []);
        }
      } catch (error) {
        console.error("Failed to fetch profiles:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfiles();
  }, [user, searchQuery, selectedInterest]);

  const handleSendMessage = async () => {
    if (!user || !messageDialogProfile || !message.trim()) return;

    setSending(true);
    try {
      const response = await fetch("/api/conversations/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          otherUserId: messageDialogProfile.userId,
          initialMessage: message
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Message sent!",
          description: "Your message has been sent"
        });
        setMessageDialogProfile(null);
        setMessage("");
        router.push(`/messages?conversation=${data.conversationId}`);
      } else {
        throw new Error("Failed to send message");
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

  const researchInterests = [
    "Machine Learning",
    "Artificial Intelligence",
    "Data Science",
    "Computer Vision",
    "Natural Language Processing",
    "Robotics",
    "Cybersecurity",
    "Web Development",
    "Mobile Development"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Instagram/LinkedIn Style Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-lg">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <Link href="/intro" className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">IB</span>
              </div>
              <span className="font-bold text-xl hidden sm:block">Discover</span>
            </Link>

            {/* Search Bar */}
            <div className="flex-1 max-w-md relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search people..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-muted/50 border-none"
              />
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowFilters(!showFilters)}
                className="relative"
              >
                <Filter className="h-5 w-5" />
                {selectedInterest && (
                  <div className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full" />
                )}
              </Button>
              <Button variant="ghost" size="icon" asChild>
                <Link href="/messages">
                  <MessageCircle className="h-5 w-5" />
                </Link>
              </Button>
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

          {/* Filter Bar */}
          {showFilters && (
            <div className="mt-3 pb-2 flex gap-2 overflow-x-auto">
              <Button
                size="sm"
                variant={!selectedInterest ? "default" : "outline"}
                onClick={() => setSelectedInterest("")}
              >
                All
              </Button>
              {researchInterests.map((interest) => (
                <Button
                  key={interest}
                  size="sm"
                  variant={selectedInterest === interest ? "default" : "outline"}
                  onClick={() => setSelectedInterest(interest)}
                  className="whitespace-nowrap"
                >
                  {interest}
                </Button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Feed Content */}
      <main className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-14 h-14 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-1/3" />
                      <div className="h-3 bg-muted rounded w-1/4" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 bg-muted rounded" />
                    <div className="h-3 bg-muted rounded w-5/6" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Search className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No profiles found</h3>
              <p className="text-sm text-muted-foreground text-center max-w-sm">
                Try adjusting your search or clear filters to see more people
              </p>
              {(searchQuery || selectedInterest) && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedInterest("");
                  }}
                >
                  Clear filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {profiles.map((profile) => (
              <Card key={profile.userId} className="overflow-hidden hover:shadow-md transition-shadow">
                {/* Profile Header */}
                <CardContent className="p-0">
                  <div className="p-6">
                    <div className="flex items-start gap-4">
                      <Link href={`/profile/${profile.userId}`}>
                        <Avatar className="h-14 w-14 ring-2 ring-background cursor-pointer hover:ring-blue-500 transition-all">
                          <AvatarImage src={profile.profilePictureUrl} alt={profile.name} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                            {profile.name?.substring(0, 2).toUpperCase() || "??"}
                          </AvatarFallback>
                        </Avatar>
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link href={`/profile/${profile.userId}`} className="hover:underline">
                          <h3 className="font-semibold text-lg truncate">{profile.name}</h3>
                        </Link>
                        <p className="text-sm text-muted-foreground truncate">
                          {profile.currentSchool || "Student"}
                          {profile.educationLevel && ` • ${profile.educationLevel}`}
                        </p>
                        {profile.graduationYear && (
                          <p className="text-xs text-muted-foreground">
                            Class of {profile.graduationYear}
                          </p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        asChild
                      >
                        <Link href={`/profile/${profile.userId}`}>
                          View Profile
                        </Link>
                      </Button>
                    </div>

                    {/* Research Description */}
                    {profile.researchDescription && (
                      <p className="mt-4 text-sm leading-relaxed">
                        {profile.researchDescription}
                      </p>
                    )}

                    {/* Research Interests Tags */}
                    {profile.researchInterests && profile.researchInterests.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {profile.researchInterests.map((interest, idx) => (
                          <Badge
                            key={idx}
                            variant="secondary"
                            className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                            onClick={() => setSelectedInterest(interest)}
                          >
                            #{interest.toLowerCase().replace(/\s+/g, '')}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Action Bar */}
                  <div className="border-t border-border px-6 py-3 flex items-center gap-6 text-muted-foreground">
                    <button
                      onClick={() => setMessageDialogProfile(profile)}
                      className="flex items-center gap-2 hover:text-blue-600 transition-colors"
                    >
                      <MessageCircle className="h-5 w-5" />
                      <span className="text-sm font-medium">Message</span>
                    </button>
                    <button className="flex items-center gap-2 hover:text-red-600 transition-colors">
                      <Heart className="h-5 w-5" />
                      <span className="text-sm font-medium">Save</span>
                    </button>
                    <button className="flex items-center gap-2 hover:text-primary transition-colors">
                      <Bookmark className="h-5 w-5" />
                      <span className="text-sm font-medium">Bookmark</span>
                    </button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Results Footer */}
        {!loading && profiles.length > 0 && (
          <p className="text-center text-sm text-muted-foreground py-8">
            Showing {profiles.length} {profiles.length === 1 ? 'person' : 'people'}
            {selectedInterest && ` interested in ${selectedInterest}`}
          </p>
        )}
      </main>

      {/* Message Dialog */}
      {messageDialogProfile && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg">
            <CardContent className="p-0">
              {/* Header */}
              <div className="border-b border-border p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={messageDialogProfile.profilePictureUrl} alt={messageDialogProfile.name} />
                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                      {messageDialogProfile.name?.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold">{messageDialogProfile.name}</h3>
                    <p className="text-xs text-muted-foreground">{messageDialogProfile.school}</p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setMessageDialogProfile(null);
                    setMessage("");
                  }}
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </div>

              {/* Message Input */}
              <div className="p-4 space-y-4">
                <Textarea
                  placeholder={`Send a message to ${messageDialogProfile.name?.split(' ')[0]}...`}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
                <div className="flex items-center gap-2">
                  <Button
                    className="flex-1"
                    onClick={handleSendMessage}
                    disabled={!message.trim() || sending}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    {sending ? "Sending..." : "Send"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setMessageDialogProfile(null);
                      setMessage("");
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bottom Navigation - Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border sm:hidden z-40">
        <div className="flex justify-around py-3">
          <Link href="/discover" className="flex flex-col items-center gap-1 text-blue-600">
            <Search className="h-6 w-6" />
            <span className="text-xs font-medium">Discover</span>
          </Link>
          <Link href="/messages" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
            <MessageCircle className="h-6 w-6" />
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

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block fixed right-8 top-24 w-72 space-y-4">
        <Card>
          <CardContent className="p-4">
            <h3 className="font-semibold mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href={`/profile/${user?.uid}`}>
                  View Profile
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/messages">
                  View Messages
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/intro">
                  Back to Home
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {selectedInterest && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-sm">Active Filter</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedInterest("")}
                  className="h-auto p-0 text-xs"
                >
                  Clear
                </Button>
              </div>
              <Badge variant="default">{selectedInterest}</Badge>
            </CardContent>
          </Card>
        )}
      </aside>
    </div>
  );
}
