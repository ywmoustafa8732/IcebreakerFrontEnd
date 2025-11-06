"use client";

import { useState, useEffect } from "react";
import { Search, Filter, MessageCircle, Mail, Users, ArrowRight, User } from "lucide-react";
import Link from "next/link";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import type { UserProfile } from "@/types/profile";
import type { ConversationSummary } from "@/types/conversation";

export default function DiscoverPage() {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  
  // Profiles state
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedInterest, setSelectedInterest] = useState("");
  
  // Conversations state
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);

  // Fetch profiles
  useEffect(() => {
    const fetchProfiles = async () => {
      if (!user) return;

      setLoadingProfiles(true);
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
        setLoadingProfiles(false);
      }
    };

    fetchProfiles();
  }, [user, searchQuery, selectedInterest]);

  // Fetch conversations
  useEffect(() => {
    const fetchConversations = async () => {
      if (!user) return;

      setLoadingConversations(true);
      try {
        const response = await fetch(`/api/conversations?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          setConversations(data.conversations || []);
        }
      } catch (error) {
        console.error("Failed to fetch conversations:", error);
      } finally {
        setLoadingConversations(false);
      }
    };

    fetchConversations();
    
    // Refresh conversations every 30 seconds
    const interval = setInterval(fetchConversations, 30000);
    return () => clearInterval(interval);
  }, [user]);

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
    <AppShell>
      <div className="space-y-6">
        {/* Header with Search */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Discover</h1>
              <p className="text-muted-foreground">
                Find people with shared interests and start conversations
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" asChild>
                <Link href="/profile">
                  <User className="mr-2 h-4 w-4" />
                  My Profile
                </Link>
              </Button>
            </div>
          </div>

          {/* Search Bar - LinkedIn Style */}
          <div className="flex flex-col sm:flex-row gap-4 bg-card border border-border rounded-lg p-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search people by name, school, or interests..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11 bg-background"
              />
            </div>
            <Select value={selectedInterest || "all"} onValueChange={(value) => setSelectedInterest(value === "all" ? "" : value)}>
              <SelectTrigger className="w-full sm:w-[250px] h-11">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="All Interests" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Interests</SelectItem>
                {researchInterests.map((interest) => (
                  <SelectItem key={interest} value={interest}>
                    {interest}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs defaultValue="people" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="people">
              <Users className="mr-2 h-4 w-4" />
              People
            </TabsTrigger>
            <TabsTrigger value="conversations">
              <MessageCircle className="mr-2 h-4 w-4" />
              Messages
              {conversations.length > 0 && (
                <Badge variant="secondary" className="ml-2">{conversations.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* People Tab */}
          <TabsContent value="people" className="space-y-6 mt-6">
            {/* Results Count */}
            {!loadingProfiles && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {profiles.length} {profiles.length === 1 ? 'person' : 'people'} found
                  {selectedInterest && ` in ${selectedInterest}`}
                </p>
              </div>
            )}

            {/* Profiles Grid */}
            {loadingProfiles ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-muted" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-3/4" />
                          <div className="h-3 bg-muted rounded w-1/2" />
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : profiles.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Users className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-lg font-medium">No profiles found</p>
                  <p className="text-sm text-muted-foreground">
                    Try adjusting your search or filters
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {profiles.map((profile) => (
                  <Card key={profile.userId} className="hover:border-primary/50 transition-all">
                    <CardHeader>
                      <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16">
                          <AvatarImage src={profile.profilePictureUrl} alt={profile.name} />
                          <AvatarFallback>
                            {profile.name?.substring(0, 2).toUpperCase() || "??"}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg truncate">{profile.name}</CardTitle>
                          <p className="text-sm text-muted-foreground truncate">
                            {profile.school || "No school listed"}
                          </p>
                          {profile.educationLevel && (
                            <Badge variant="secondary" className="mt-1">
                              {profile.educationLevel}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {profile.researchInterests && profile.researchInterests.length > 0 && (
                        <div>
                          <p className="text-sm font-medium mb-2">Research Interests</p>
                          <div className="flex flex-wrap gap-1">
                            {profile.researchInterests.slice(0, 3).map((interest, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {interest}
                              </Badge>
                            ))}
                            {profile.researchInterests.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{profile.researchInterests.length - 3}
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}

                      {profile.researchDescription && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {profile.researchDescription}
                        </p>
                      )}

                      <Button className="w-full" asChild>
                        <Link href={`/connect/${profile.userId}`}>
                          <MessageCircle className="mr-2 h-4 w-4" />
                          Break the Ice
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Conversations Tab */}
          <TabsContent value="conversations" className="space-y-4 mt-6">
            {loadingConversations ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-muted" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-muted rounded w-1/3" />
                          <div className="h-3 bg-muted rounded w-2/3" />
                        </div>
                      </div>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <MessageCircle className="h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-lg font-medium">No conversations yet</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    Start by breaking the ice with someone!
                  </p>
                  <Button asChild>
                    <Link href="/discover">
                      <Users className="mr-2 h-4 w-4" />
                      Discover People
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {conversations.map((conversation) => (
                  <Card key={conversation.id} className="hover:border-primary/50 transition-all cursor-pointer">
                    <Link href={`/messages?conversation=${conversation.id}`}>
                      <CardHeader>
                        <div className="flex items-center gap-4">
                          <Avatar className="h-12 w-12">
                            <AvatarImage 
                              src={conversation.otherUser.profilePictureUrl} 
                              alt={conversation.otherUser.name} 
                            />
                            <AvatarFallback>
                              {conversation.otherUser.name?.substring(0, 2).toUpperCase() || "??"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-base truncate">
                                {conversation.otherUser.name}
                              </CardTitle>
                              {conversation.unreadCount > 0 && (
                                <Badge variant="default" className="ml-2">
                                  {conversation.unreadCount}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground truncate mt-1">
                              {conversation.lastMessage}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(conversation.lastMessageAt).toLocaleDateString()}
                            </p>
                          </div>
                          <ArrowRight className="h-5 w-5 text-muted-foreground" />
                        </div>
                      </CardHeader>
                    </Link>
                  </Card>
                ))}
              </div>
            )}

            <div className="flex justify-center pt-4">
              <Button variant="outline" asChild>
                <Link href="/messages">
                  <Mail className="mr-2 h-4 w-4" />
                  View All Messages
                </Link>
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}

