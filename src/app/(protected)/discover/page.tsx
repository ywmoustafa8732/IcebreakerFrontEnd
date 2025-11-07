"use client";

import { useState, useEffect } from "react";
import { Search, Heart, MessageCircle, Bookmark, ArrowLeft, Send, Filter, Users, FileText, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { signOut as firebaseSignOut } from "firebase/auth";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { getFirebaseAuth } from "@/lib/firebase-client";
import type { UserProfile } from "@/types/profile";
import type { Post } from "@/types/post";
import { useTutorial } from "@/hooks/use-tutorial";
import { TutorialOverlay } from "@/components/tutorial/tutorial-overlay";

export default function DiscoverPage() {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const unreadMessages = useUnreadMessages();
  const unreadDisplay = unreadMessages > 99 ? "99+" : unreadMessages.toString();
  const hasUnread = unreadMessages > 0;
  const { step, completeStep, skipTutorial } = useTutorial();
  const [discoverOverlayDismissed, setDiscoverOverlayDismissed] = useState(true);
  const [postsOverlayDismissed, setPostsOverlayDismissed] = useState(true);
  
  // Tab state
  const [activeTab, setActiveTab] = useState<"people" | "posts">("people");
  
  // People data
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedInterest, setSelectedInterest] = useState("");
  
  // Posts data
  const [posts, setPosts] = useState<Post[]>([]);
  const [commentingOnPost, setCommentingOnPost] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  
  // Common state
  const [loading, setLoading] = useState(true);
  const [messageDialogProfile, setMessageDialogProfile] = useState<UserProfile | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const tabParam = searchParams.get("tab");

  useEffect(() => {
    if (tabParam === "posts") {
      setActiveTab("posts");
    } else if (tabParam === "people") {
      setActiveTab("people");
    }
  }, [tabParam]);

  useEffect(() => {
    if (step === "discover") {
      setDiscoverOverlayDismissed(false);
      setActiveTab("people");
    } else {
      setDiscoverOverlayDismissed(true);
    }

    if (step === "posts") {
      setPostsOverlayDismissed(false);
      setActiveTab("posts");
    } else {
      setPostsOverlayDismissed(true);
    }
  }, [step]);

  const showDiscoverTutorial = step === "discover" && !discoverOverlayDismissed;
  const showPostsTutorial = step === "posts" && !postsOverlayDismissed;

  // Fetch profiles for People tab
  useEffect(() => {
    const fetchProfiles = async () => {
      if (!user || activeTab !== "people") return;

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
  }, [user, searchQuery, selectedInterest, activeTab]);

  // Fetch posts for Posts tab
  useEffect(() => {
    const fetchPosts = async () => {
      if (!user || activeTab !== "posts") return;

      setLoading(true);
      try {
        const response = await fetch("/api/posts/feed");
        if (response.ok) {
          const data = await response.json();
          console.log("[Discover] Fetched posts:", data.posts?.length || 0);
          setPosts(data.posts || []);
        } else {
          console.error("[Discover] Failed to fetch posts:", await response.text());
        }
      } catch (error) {
        console.error("[Discover] Error fetching posts:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [user, activeTab]);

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

  const handleLike = async (postId: string) => {
    if (!user) return;

    try {
      const response = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (response.ok) {
        const data = await response.json();
        setPosts(posts.map(post =>
          post.id === postId
            ? { ...post, likes: data.likes, likedBy: data.liked ? [...post.likedBy, user.uid] : post.likedBy.filter(id => id !== user.uid) }
            : post
        ));
      }
    } catch (error) {
      console.error("Error liking post:", error);
    }
  };

  const handleComment = async (postId: string) => {
    if (!user || !newComment.trim()) return;

    try {
      const response = await fetch(`/api/posts/${postId}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          content: newComment
        })
      });

      if (response.ok) {
        const data = await response.json();
        setPosts(posts.map(post =>
          post.id === postId
            ? { ...post, comments: [...post.comments, data.comment] }
            : post
        ));
        setNewComment("");
        setCommentingOnPost(null);
        toast({
          title: "Comment added!",
          description: "Your comment has been posted"
        });
      }
    } catch (error) {
      console.error("Error adding comment:", error);
      toast({
        title: "Failed to comment",
        description: "Please try again",
        variant: "destructive"
      });
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!user) return;

    if (!confirm("Are you sure you want to delete this post? This action cannot be undone.")) {
      return;
    }

    try {
      const response = await fetch(`/api/posts/${postId}/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (response.ok) {
        setPosts(posts.filter(post => post.id !== postId));
        toast({
          title: "Post deleted",
          description: "Your post has been removed"
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete post");
      }
    } catch (error) {
      console.error("Error deleting post:", error);
      toast({
        title: "Failed to delete post",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  };

  const handleSignOut = async () => {
    try {
      const auth = getFirebaseAuth();
      await firebaseSignOut(auth);
      router.replace("/intro");
    } catch (error) {
      console.error("Sign-out failed:", error);
      toast({
        title: "Failed to sign out",
        description: "Please try again",
        variant: "destructive"
      });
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
                placeholder={activeTab === "people" ? "Search people..." : "Search posts..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-muted/50 border-none"
              />
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              {activeTab === "people" && (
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
              )}
              <Button variant="ghost" size="icon" asChild>
                <Link
                  href="/messages"
                  className="relative inline-flex h-full w-full items-center justify-center"
                >
                  <MessageCircle className="h-5 w-5" />
                  {hasUnread && (
                    <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-[4px] text-[10px] font-semibold text-white">
                      {unreadDisplay}
                    </span>
                  )}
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

          {/* Tabs */}
          <div className="mt-3 flex gap-4 border-b border-border">
            <button
              onClick={() => setActiveTab("people")}
              className={`pb-3 px-1 flex items-center gap-2 transition-colors border-b-2 -mb-px ${ activeTab === "people"
                  ? "border-blue-600 text-blue-600 font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-5 w-5" />
              <span>People</span>
            </button>
            <button
              onClick={() => setActiveTab("posts")}
              className={`pb-3 px-1 flex items-center gap-2 transition-colors border-b-2 -mb-px ${
                activeTab === "posts"
                  ? "border-blue-600 text-blue-600 font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <FileText className="h-5 w-5" />
              <span>Posts</span>
            </button>
          </div>

          {/* Filter Bar (only for People tab) */}
          {showFilters && activeTab === "people" && (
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
        {activeTab === "people" ? (
          // PEOPLE TAB
          loading ? (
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
            <>
              <div className="space-y-6">
                {profiles.map((profile) => (
                  <Card key={profile.userId} className="overflow-hidden hover:shadow-md transition-shadow">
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
                          <Button size="sm" variant="outline" asChild>
                            <Link href={`/profile/${profile.userId}`}>
                              View Profile
                            </Link>
                          </Button>
                        </div>

                        {profile.researchDescription && (
                          <p className="mt-4 text-sm leading-relaxed">
                            {profile.researchDescription}
                          </p>
                        )}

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

              {!loading && profiles.length > 0 && (
                <p className="text-center text-sm text-muted-foreground py-8">
                  Showing {profiles.length} {profiles.length === 1 ? 'person' : 'people'}
                  {selectedInterest && ` interested in ${selectedInterest}`}
                </p>
              )}
            </>
          )
        ) : (
          // POSTS TAB
          loading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-muted" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-muted rounded w-1/4" />
                        <div className="h-2 bg-muted rounded w-1/6" />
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
          ) : posts.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16">
                <FileText className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No posts yet</h3>
                <p className="text-sm text-muted-foreground text-center max-w-sm">
                  Be the first to share your research! Go to your profile to create a post.
                </p>
                <Button variant="outline" className="mt-4" asChild>
                  <Link href={`/profile/${user?.uid}`}>
                    Go to Profile
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="space-y-6">
                {posts.map((post) => {
                  const isLiked = post.likedBy.includes(user?.uid || "");
                  return (
                    <Card key={post.id} className="overflow-hidden">
                      <CardContent className="p-0">
                        <div className="p-4 flex items-center gap-3">
                          <Link href={`/profile/${post.userId}`}>
                            <Avatar className="h-10 w-10 cursor-pointer hover:ring-2 hover:ring-blue-500">
                              <AvatarImage src={post.userProfilePicture} />
                              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                                {post.userName?.substring(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                          </Link>
                          <div className="flex-1">
                            <Link href={`/profile/${post.userId}`} className="hover:underline">
                              <h4 className="font-semibold">{post.userName}</h4>
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(post.timestamp), { addSuffix: true })}
                            </p>
                          </div>
                          {post.userId === user?.uid && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeletePost(post.id)}
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            >
                              Delete
                            </Button>
                          )}
                        </div>

                        <div className="px-4 pb-3">
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
                        </div>

                        {post.imageUrl && (
                          <div className="px-4 pb-3">
                            <img
                              src={post.imageUrl}
                              alt="Post image"
                              className="w-full rounded-lg max-h-96 object-cover"
                            />
                          </div>
                        )}

                        <div className="border-t border-border px-4 py-3 flex items-center gap-6">
                          <button
                            onClick={() => handleLike(post.id)}
                            className="flex items-center gap-2 hover:text-red-600 transition-colors group"
                          >
                            <Heart className={`h-5 w-5 ${isLiked ? "fill-red-600 text-red-600" : ""}`} />
                            <span className="text-sm font-medium">{post.likes}</span>
                          </button>
                          <button
                            onClick={() => setCommentingOnPost(commentingOnPost === post.id ? null : post.id)}
                            className="flex items-center gap-2 hover:text-blue-600 transition-colors"
                          >
                            <MessageCircle className="h-5 w-5" />
                            <span className="text-sm font-medium">{post.comments.length}</span>
                          </button>
                        </div>

                        {post.comments.length > 0 && (
                          <div className="border-t border-border px-4 py-3 space-y-3">
                            {post.comments.map((comment, idx) => (
                              <div key={idx} className="flex gap-3">
                                <Link href={`/profile/${comment.userId}`}>
                                  <Avatar className="h-8 w-8 cursor-pointer">
                                    <AvatarImage src={comment.userProfilePicture} />
                                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                                      {comment.userName?.substring(0, 2).toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                </Link>
                                <div className="flex-1">
                                  <div className="bg-muted rounded-2xl px-3 py-2">
                                    <Link href={`/profile/${comment.userId}`} className="hover:underline">
                                      <p className="font-semibold text-sm">{comment.userName}</p>
                                    </Link>
                                    <p className="text-sm">{comment.content}</p>
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1 px-3">
                                    {formatDistanceToNow(new Date(comment.timestamp), { addSuffix: true })}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {commentingOnPost === post.id && (
                          <div className="border-t border-border px-4 py-3">
                            <div className="flex gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                                  {user?.email?.substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 flex gap-2">
                                <Input
                                  placeholder="Write a comment..."
                                  value={newComment}
                                  onChange={(e) => setNewComment(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" && !e.shiftKey) {
                                      e.preventDefault();
                                      handleComment(post.id);
                                    }
                                  }}
                                  className="flex-1"
                                />
                                <Button
                                  size="sm"
                                  onClick={() => handleComment(post.id)}
                                  disabled={!newComment.trim()}
                                >
                                  <Send className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              <p className="text-center text-sm text-muted-foreground py-8">
                Showing {posts.length} {posts.length === 1 ? 'post' : 'posts'}
              </p>
            </>
          )
        )}
      </main>

      {/* Message Dialog */}
      {messageDialogProfile && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg">
            <CardContent className="p-0">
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
                    <p className="text-xs text-muted-foreground">{messageDialogProfile.currentSchool}</p>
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
          <Link
            href="/messages"
            className="relative flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            <MessageCircle className="h-6 w-6" />
            {hasUnread && (
              <span className="absolute -top-1 -right-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-[4px] text-[10px] font-semibold text-white">
                {unreadDisplay}
              </span>
            )}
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
      <aside className="hidden lg:block fixed right-8 top-32 w-72 space-y-4">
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
                <Link href="/messages" className="flex w-full items-center justify-between">
                  <span>View Messages</span>
                  {hasUnread && (
                    <Badge
                      variant="destructive"
                      className="ml-2 h-5 min-w-[24px] justify-center px-2 text-[11px]"
                    >
                      {unreadDisplay}
                    </Badge>
                  )}
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/intro">
                  Back to Home
                </Link>
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" 
                onClick={handleSignOut}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

        {selectedInterest && activeTab === "people" && (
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

      {showDiscoverTutorial ? (
        <TutorialOverlay
          stepLabel="Step 3 of 5"
          title="Discover people to connect with"
          description={
            <div className="space-y-3">
              <p>
                Use the search bar, filters, and People tab to find professionals that match your goals. Tap a profile to view their details or start a message.
              </p>
              <p className="text-xs text-muted-foreground">
                Ready to reach out? Let’s look at the messaging experience next.
              </p>
            </div>
          }
          primaryLabel="Next: Messaging"
          onPrimary={() => {
            setDiscoverOverlayDismissed(true);
            completeStep("discover");
            router.push("/messages?tutorial=1");
          }}
          secondaryLabel="Skip tutorial"
          onSecondary={() => {
            setDiscoverOverlayDismissed(true);
            skipTutorial();
          }}
        />
      ) : null}

      {showPostsTutorial ? (
        <TutorialOverlay
          stepLabel="Step 5 of 5"
          title="Explore and share posts"
          description={
            <div className="space-y-3">
              <p>
                Switch to the Posts tab to browse updates from the community. Like, comment, or create your own post with research highlights, wins, or questions.
              </p>
              <p className="text-xs text-muted-foreground">
                Staying active helps others learn about you and makes it easier to start conversations.
              </p>
            </div>
          }
          primaryLabel="Finish tutorial"
          onPrimary={() => {
            setPostsOverlayDismissed(true);
            completeStep("posts");
          }}
          secondaryLabel="Skip tutorial"
          onSecondary={() => {
            setPostsOverlayDismissed(true);
            skipTutorial();
          }}
        />
      ) : null}
    </div>
  );
}

