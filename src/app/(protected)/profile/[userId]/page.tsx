"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Edit, MessageCircle, Heart, Send, Calendar, GraduationCap, Image as ImageIcon, X, MessageSquare, Bookmark } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import type { UserProfile } from "@/types/profile";
import type { Post } from "@/types/post";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isAdminEmail } from "@/lib/admin";

type ProfileViewPageProps = {
  params: { userId: string };
};

type LinkSummary = {
  id: string;
  createdAt?: string | null;
  otherUser: {
    userId: string;
    name: string;
    profilePictureUrl?: string | null;
    currentSchool?: string | null;
    educationLevel?: UserProfile["educationLevel"] | null;
    researchInterests: string[];
  };
};

export default function ProfileViewPage({ params }: ProfileViewPageProps) {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [posting, setPosting] = useState(false);
  const [postImage, setPostImage] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [commentingOnPost, setCommentingOnPost] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [activeProfileTab, setActiveProfileTab] = useState<"posts" | "liked" | "saved">("posts");
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [links, setLinks] = useState<LinkSummary[]>([]);
  const [linksLoading, setLinksLoading] = useState(true);
  const [linksDialogOpen, setLinksDialogOpen] = useState(false);
  const savedStorageKey = user ? `icebreaker:saved:${user.uid}` : null;
  const viewerId = user?.uid || "";
 
  const isOwnProfile = user?.uid === params.userId;
  const isAdmin = isAdminEmail(user?.email ?? null);
  const canManageProfile = isOwnProfile || isAdmin;
  const [deletingProfile, setDeletingProfile] = useState(false);

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/profile?userId=${params.userId}`);
        if (response.ok) {
          const data = await response.json();
          setProfile(data.profile);
        } else if (response.status === 410 || response.status === 404) {
          setProfile(null);
        }
      } catch (error) {
        console.error("Failed to fetch profile:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [params.userId]);
 
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!savedStorageKey) {
      setSavedPostIds([]);
      return;
    }

    try {
      const stored = window.localStorage.getItem(savedStorageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        setSavedPostIds(Array.isArray(parsed) ? parsed : []);
      } else {
        setSavedPostIds([]);
      }
    } catch (error) {
      console.error("Failed to parse saved posts from storage", error);
      setSavedPostIds([]);
    }
  }, [savedStorageKey]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!savedStorageKey) return;
    window.localStorage.setItem(savedStorageKey, JSON.stringify(savedPostIds));
  }, [savedPostIds, savedStorageKey]);

  // Fetch posts
  useEffect(() => {
    const fetchPosts = async () => {
      setLoadingPosts(true);
      try {
        console.log("[ProfilePage] Fetching posts for userId:", params.userId);
        const response = await fetch(`/api/posts?userId=${params.userId}`);
        if (response.ok) {
          const data = await response.json();
          console.log("[ProfilePage] Fetched posts:", data.posts?.length || 0);
          console.log("[ProfilePage] Posts data:", data.posts);
          setPosts(data.posts || []);
        } else {
          console.error("[ProfilePage] Failed to fetch posts:", await response.text());
        }
      } catch (error) {
        console.error("[ProfilePage] Error fetching posts:", error);
      } finally {
        setLoadingPosts(false);
      }
    };

    fetchPosts();
  }, [params.userId]);

  useEffect(() => {
    const fetchLinks = async () => {
      setLinksLoading(true);
      try {
        const response = await fetch(`/api/links?userId=${params.userId}`);
        if (response.ok) {
          const data = await response.json();
          const fetchedLinks: LinkSummary[] = data.links || [];
          setLinks(fetchedLinks);

          setProfile((prev) =>
            prev ? { ...prev, linkCount: typeof data.total === "number" ? data.total : fetchedLinks.length } : prev
          );
        } else {
          setLinks([]);
        }
      } catch (error) {
        console.error("[ProfilePage] Error fetching links:", error);
        setLinks([]);
      } finally {
        setLinksLoading(false);
      }
    };

    fetchLinks();
  }, [params.userId]);

  useEffect(() => {
    const fetchFeed = async () => {
      setLoadingFeed(true);
      try {
        const response = await fetch("/api/posts/feed");
        if (response.ok) {
          const data = await response.json();
          setFeedPosts(data.posts || []);
        }
      } catch (error) {
        console.error("[ProfilePage] Error fetching feed posts:", error);
      } finally {
        setLoadingFeed(false);
      }
    };

    fetchFeed();
  }, []);

  const combinedPosts = useMemo(() => {
    const map = new Map<string, Post>();
    [...feedPosts, ...posts].forEach((post) => {
      map.set(post.id, post);
    });
    return Array.from(map.values());
  }, [feedPosts, posts]);

  const likedPosts = useMemo(
    () => combinedPosts.filter((post) => post.likedBy?.includes(profile?.userId || "")),
    [combinedPosts, profile?.userId]
  );

  const savedPosts = useMemo(
    () => combinedPosts.filter((post) => savedPostIds.includes(post.id)),
    [combinedPosts, savedPostIds]
  );

  const updatePostCollections = (postId: string, updater: (post: Post) => Post) => {
    setPosts((prev) => prev.map((post) => (post.id === postId ? updater(post) : post)));
    setFeedPosts((prev) => prev.map((post) => (post.id === postId ? updater(post) : post)));
  };

  const handleCreatePost = async () => {
    if (!user || !newPost.trim()) return;

    setPosting(true);
    try {
      let imageUrl = null;

      // Upload image if present
      if (postImage) {
        setUploadingImage(true);
        const formData = new FormData();
        formData.append("file", postImage);
        formData.append("userId", user.uid);

        const uploadResponse = await fetch("/api/posts/upload-image", {
          method: "POST",
          body: formData
        });

        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json();
          imageUrl = uploadData.url;
        } else {
          console.error("Failed to upload image:", await uploadResponse.text());
        }
        setUploadingImage(false);
      }

      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          content: newPost,
          imageUrl
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log("[ProfilePage] Post created successfully:", data.post);
        setPosts((prev) => [data.post, ...prev]);
        setFeedPosts((prev) => [data.post, ...prev.filter((post) => post.id !== data.post.id)]);
        setNewPost("");
        setPostImage(null);
        toast({
          title: "Post created!",
          description: "Your research post has been shared"
        });
        
        // Refresh posts list to ensure consistency
        setTimeout(async () => {
          const refreshResponse = await fetch(`/api/posts?userId=${params.userId}`);
          if (refreshResponse.ok) {
            const refreshData = await refreshResponse.json();
            console.log("[ProfilePage] Refreshed posts after creation:", refreshData.posts?.length);
            setPosts(refreshData.posts || []);
          }
        }, 1000);
      } else {
        const errorData = await response.json();
        console.error("Failed to create post:", errorData);
        throw new Error(errorData.error || "Failed to create post");
      }
    } catch (error) {
      console.error("Error creating post:", error);
      toast({
        title: "Failed to create post",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    } finally {
      setPosting(false);
      setUploadingImage(false);
    }
  };

  const handleLike = async (postId: string) => {
    if (!viewerId) return;

    try {
      const response = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: viewerId })
      });

      if (response.ok) {
        const data = await response.json();
        updatePostCollections(postId, (post) => {
          const likedBy = data.liked
            ? Array.from(new Set([...(post.likedBy || []), viewerId]))
            : (post.likedBy || []).filter((id) => id !== viewerId);

          return {
            ...post,
            likes: data.likes,
            likedBy
          };
        });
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
        updatePostCollections(postId, (post) => ({
          ...post,
          comments: [...(post.comments || []), data.comment]
        }));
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

  const handleDeleteComment = async (postId: string, commentId: string) => {
    if (!user) return;

    if (!confirm("Delete your comment?")) {
      return;
    }

    try {
      const response = await fetch(`/api/posts/${postId}/comment/${commentId}/delete`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete comment");
      }

      updatePostCollections(postId, (post) => ({
        ...post,
        comments: (post.comments || []).filter((comment) => comment.id !== commentId)
      }));

      toast({
        title: "Comment deleted",
        description: "Your comment has been removed."
      });
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast({
        title: "Failed to delete comment",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  };

  const handleToggleSave = (postId: string) => {
    if (!viewerId || !savedStorageKey) {
      toast({
        title: "Sign in to save posts",
        description: "Create an account or sign in to keep track of saved posts.",
        variant: "destructive"
      });
      return;
    }

    setSavedPostIds((prev) => {
      const isSaved = prev.includes(postId);
      return isSaved ? prev.filter((id) => id !== postId) : [...prev, postId];
    });
  };

  const handleDeletePost = async (postId: string) => {
    if (!user) return;

    // Confirm deletion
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
        setPosts((prev) => prev.filter((post) => post.id !== postId));
        setFeedPosts((prev) => prev.filter((post) => post.id !== postId));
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

  const handleDeleteProfile = async () => {
    if (!user || !canManageProfile) return;

    const deletingSelf = isOwnProfile;
    const confirmationMessage = deletingSelf
      ? "Delete your profile? Your posts and profile details will be removed. You can recover within 30 days."
      : "Remove this profile from IceBreaker? Their posts and details will be removed (recoverable within 30 days).";

    if (!confirm(confirmationMessage)) {
      return;
    }

    setDeletingProfile(true);
    try {
      const response = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          targetUserId: params.userId
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to delete profile");
      }

      setProfile(null);
      setPosts([]);
      setFeedPosts([]);

      toast({
        title: "Profile scheduled for deletion",
        description: deletingSelf
          ? "Sign back in within 30 days to recover your profile."
          : "The user can recover their profile within 30 days."
      });

      router.push(deletingSelf ? "/onboarding" : "/discover");
    } catch (error) {
      console.error("Error deleting profile:", error);
      toast({
        title: "Failed to delete profile",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    } finally {
      setDeletingProfile(false);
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

  const profileFirstName = profile.name?.split(" ")[0] || "This user";
  const linkCount = typeof profile.linkCount === "number" ? profile.linkCount : links.length;
  const profileTabs: Array<{ id: "posts" | "liked" | "saved"; label: string }> = [
    { id: "posts", label: "Posts" },
    { id: "liked", label: "Liked" },
    { id: "saved", label: "Saved" }
  ];
  const displayPosts =
    activeProfileTab === "posts"
      ? posts
      : activeProfileTab === "liked"
        ? likedPosts
        : savedPosts;
  const isTabLoading = activeProfileTab === "posts" ? loadingPosts : loadingFeed;

  const renderPostCard = (post: Post) => {
    const hasLiked = post.likedBy?.includes(viewerId);
    const hasSaved = savedPostIds.includes(post.id);
    const comments = post.comments || [];
    const totalComments = comments.length;
    const isCommenting = commentingOnPost === post.id;
    const postInitials =
      post.userName?.substring(0, 2).toUpperCase() ||
      profile.name?.substring(0, 2).toUpperCase() ||
      "??";
    const viewerInitials = user?.email?.substring(0, 2).toUpperCase() || "ME";

    return (
      <Card key={post.id} className="rounded-2xl border border-border/60 bg-card/95 shadow-sm">
        <CardContent className="space-y-6 p-6">
          <div className="flex items-start gap-4">
            <Avatar className="h-11 w-11 border border-border/60">
              <AvatarImage src={post.userProfilePicture} alt={post.userName} />
              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                {postInitials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Link href={`/profile/${post.userId}`} className="hover:underline">
                    <p className="text-sm font-semibold text-foreground sm:text-base">{post.userName}</p>
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(post.timestamp), { addSuffix: true })}
                  </p>
                </div>
                {post.userId === viewerId && (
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
            </div>
          </div>

          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {post.content}
          </p>

          {post.imageUrl && (
            <img
              src={post.imageUrl}
              alt="Post"
              className="max-h-96 w-full rounded-xl border border-border/60 object-cover"
            />
          )}

          <div className="flex flex-wrap items-center gap-4 border-t border-border/60 pt-4 text-sm text-muted-foreground">
            <button
              onClick={() => handleLike(post.id)}
              aria-pressed={hasLiked}
              className={`group flex items-center gap-2 rounded-md px-3 py-2 transition-colors ${
                hasLiked ? "text-red-600" : "hover:bg-muted/50"
              }`}
            >
              <Heart
                className={`h-5 w-5 transition-transform ${
                  hasLiked ? "scale-105 fill-current" : "group-hover:text-red-600"
                }`}
              />
              <span className="font-medium">{hasLiked ? "Liked" : "Like"}</span>
              <span>{post.likes ?? 0}</span>
            </button>
            <button
              onClick={() => setCommentingOnPost(isCommenting ? null : post.id)}
              className="flex items-center gap-2 rounded-md px-3 py-2 transition-colors hover:bg-muted/50"
            >
              <MessageSquare className="h-5 w-5" />
              <span className="font-medium">Comment</span>
              <span>{totalComments}</span>
            </button>
            <button
              onClick={() => handleToggleSave(post.id)}
              aria-pressed={hasSaved}
              className={`group flex items-center gap-2 rounded-md px-3 py-2 transition-colors ${
                hasSaved ? "text-primary" : "hover:bg-muted/50"
              } disabled:pointer-events-none disabled:opacity-60`}
              disabled={!viewerId}
            >
              <Bookmark
                className={`h-5 w-5 transition-transform ${
                  hasSaved ? "fill-current" : "group-hover:text-primary"
                }`}
              />
              <span className="font-medium">{hasSaved ? "Saved" : "Save"}</span>
            </button>
          </div>

          {totalComments > 0 && (
            <div className="space-y-3 border-t border-border/60 pt-4">
              {comments.map((comment, idx) => {
                const commentKey = comment.id || idx;
                const commentInitials = comment.userName?.substring(0, 2).toUpperCase() || "NC";
                const canDeleteComment = comment.userId === viewerId && comment.id;

                return (
                  <div key={commentKey} className="flex gap-3">
                    <Avatar className="h-8 w-8 border border-border/60">
                      <AvatarImage src={comment.userProfilePicture} alt={comment.userName} />
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                        {commentInitials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 rounded-xl bg-muted/40 px-4 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{comment.userName}</p>
                          <p className="text-sm text-muted-foreground whitespace-pre-line break-words">
                            {comment.content}
                          </p>
                          {comment.timestamp && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(comment.timestamp), { addSuffix: true })}
                            </p>
                          )}
                        </div>
                        {canDeleteComment && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteComment(post.id, comment.id!)}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {isCommenting && (
            <div className="flex gap-3 border-t border-border/60 pt-4">
              <Avatar className="h-8 w-8 border border-border/60">
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                  {viewerInitials}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-1 items-start gap-2">
                <Textarea
                  rows={2}
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleComment(post.id);
                    }
                  }}
                  className="min-h-[60px] flex-1 resize-none"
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
          )}
        </CardContent>
      </Card>
    );
  };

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
                <h1 className="font-semibold">{profile.name}</h1>
                <p className="text-xs text-muted-foreground">Profile</p>
              </div>
            </div>
            {canManageProfile && (
              <div className="flex items-center gap-2">
                {isOwnProfile && (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/profile/edit">
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Link>
                  </Button>
                )}
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleDeleteProfile}
                  disabled={deletingProfile}
                >
                  {deletingProfile ? "Deleting..." : "Delete profile"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 py-6 pb-24 space-y-6">
        {/* Profile Card */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center mb-6">
              <Avatar className="h-24 w-24 mb-4 ring-4 ring-background shadow-lg">
                <AvatarImage src={profile.profilePictureUrl} alt={profile.name} />
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-2xl">
                  {profile.name?.substring(0, 2).toUpperCase() || "??"}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-2xl font-bold mb-1">{profile.name}</h2>
              <p className="text-muted-foreground text-sm mb-4">{profile.email}</p>
              
              {/* Info Pills */}
              <div className="flex flex-wrap gap-2 justify-center mb-4">
                {profile.currentSchool && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <GraduationCap className="h-3 w-3" />
                    {profile.currentSchool}
                  </Badge>
                )}
                {profile.educationLevel && (
                  <Badge variant="outline">{profile.educationLevel}</Badge>
                )}
                {profile.graduationYear && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Class of {profile.graduationYear}
                  </Badge>
                )}
              </div>

              {/* Actions */}
              {!isOwnProfile && (
                <div className="flex gap-2 w-full max-w-sm">
                  <Button className="flex-1 bg-blue-600 hover:bg-blue-700" asChild>
                    <Link href={`/connect/${params.userId}`}>
                      <MessageCircle className="mr-2 h-4 w-4" />
                      Message
                    </Link>
                  </Button>
                </div>
              )}

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setLinksDialogOpen(true)}
                  className="rounded-xl border border-border/60 bg-muted/20 px-6 py-3 text-center shadow-sm transition-colors hover:bg-muted/40 focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <span className="block text-xl font-semibold text-foreground">{linkCount}</span>
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">Links</span>
                </button>
              </div>

              {/* Research Description */}
              {profile.researchDescription && (
                <div className="border-t border-border pt-4">
                  <h3 className="font-semibold mb-2">About</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {profile.researchDescription}
                  </p>
                </div>
              )}

              {/* Research Interests */}
              {profile.researchInterests && profile.researchInterests.length > 0 && (
                <div className="border-t border-border pt-4 mt-4">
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
            </div>

            {/* Create Post Section (Only for own profile) */}
            {isOwnProfile && (
              <Card>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={profile.profilePictureUrl} />
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                        {profile.name?.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-2">
                      <Textarea
                        placeholder="Share your research updates, findings, or ideas..."
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                        rows={3}
                        className="resize-none"
                      />
                      {postImage && (
                        <div className="relative inline-block">
                          <img 
                            src={URL.createObjectURL(postImage)} 
                            alt="Preview" 
                            className="max-h-48 rounded-lg"
                          />
                          <Button
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2 h-6 w-6"
                            onClick={() => setPostImage(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setPostImage(e.target.files?.[0] || null)}
                      />
                      <Button variant="ghost" size="sm" asChild>
                        <span>
                          <ImageIcon className="mr-2 h-4 w-4" />
                          {postImage ? "Change Image" : "Add Image"}
                        </span>
                      </Button>
                    </label>
                    <Button
                      onClick={handleCreatePost}
                      disabled={!newPost.trim() || posting || uploadingImage}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Send className="mr-2 h-4 w-4" />
                      {uploadingImage ? "Uploading..." : posting ? "Posting..." : "Post"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Posts Section */}
            <Card className="border border-border/60 bg-card/95 shadow-sm">
              <div className="grid grid-cols-3 divide-x divide-border border-b border-border text-center">
                {profileTabs.map(({ id, label }) => {
                  const isActive = activeProfileTab === id;
                  return (
                    <button
                      key={id}
                      onClick={() => setActiveProfileTab(id)}
                      className={`relative flex flex-col items-center justify-center gap-1 px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.18em] transition-colors sm:text-xs ${
                        isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`absolute inset-x-6 bottom-0 h-[3px] rounded-full transition-colors ${
                          isActive ? "bg-primary" : "bg-transparent"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <CardContent className="space-y-6 p-6">
                {isTabLoading ? (
                  <div className="space-y-4">
                    {[1, 2].map((item) => (
                      <div
                        key={item}
                        className="animate-pulse space-y-3 rounded-2xl border border-border/50 bg-muted/20 p-5"
                      >
                        <div className="h-4 w-1/3 rounded bg-muted" />
                        <div className="h-4 w-5/6 rounded bg-muted" />
                        <div className="h-4 w-2/3 rounded bg-muted" />
                      </div>
                    ))}
                  </div>
                ) : displayPosts.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border/70 bg-muted/20 p-10 text-center text-sm text-muted-foreground">
                    {activeProfileTab === "posts"
                      ? isOwnProfile
                        ? "You haven't shared any research posts yet."
                        : `${profileFirstName} hasn't posted yet.`
                      : activeProfileTab === "liked"
                        ? `${profileFirstName} hasn't liked any posts yet.`
                        : isOwnProfile
                          ? "You haven't saved any posts yet."
                          : "Saved posts are private to the account owner."}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {displayPosts.map((post) => renderPostCard(post))}
                  </div>
                )}
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      </main>
 
      <Dialog open={linksDialogOpen} onOpenChange={setLinksDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Links ({linkCount})</DialogTitle>
            <p className="text-sm text-muted-foreground">
              {isOwnProfile
                ? "These are the people you’ve linked with."
                : `${profileFirstName}’s accepted links.`}
            </p>
          </DialogHeader>
          {linksLoading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={`profile-links-skeleton-${item}`}
                  className="space-y-3 rounded-xl border border-border/50 bg-muted/30 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-muted animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/2 rounded bg-muted animate-pulse" />
                      <div className="h-3 w-1/3 rounded bg-muted animate-pulse" />
                    </div>
                  </div>
                  <div className="h-3 w-2/3 rounded bg-muted animate-pulse" />
                </div>
              ))}
            </div>
          ) : links.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/60 bg-muted/20 p-8 text-center text-sm text-muted-foreground">
              <p>
                {isOwnProfile
                  ? "You haven’t accepted any links yet. Visit Discover to find new collaborators."
                  : `${profileFirstName} hasn’t accepted any links yet.`}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="space-y-4 rounded-xl border border-border/60 bg-card/95 p-4 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 border border-border/60">
                      <AvatarImage src={link.otherUser.profilePictureUrl ?? undefined} alt={link.otherUser.name} />
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                        {link.otherUser.name.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-semibold text-foreground">{link.otherUser.name}</p>
                      {link.otherUser.currentSchool && (
                        <p className="truncate text-xs text-muted-foreground">{link.otherUser.currentSchool}</p>
                      )}
                    </div>
                  </div>
                  {link.otherUser.researchInterests?.length ? (
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      {link.otherUser.researchInterests.slice(0, 5).map((interest) => (
                        <Badge key={`${link.id}-${interest}`} variant="outline">
                          #{interest.toLowerCase().replace(/\s+/g, "")}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1" asChild>
                      <Link href={`/profile/${link.otherUser.userId}`}>View Profile</Link>
                    </Button>
                    <Button size="sm" className="flex-1" asChild>
                      <Link href={`/connect/${link.otherUser.userId}`}>Message</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Bottom Navigation - Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border sm:hidden z-40">
        <div className="flex justify-around py-3">
          <Link href="/discover" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
            <div className="h-6 w-6 flex items-center justify-center">🔍</div>
            <span className="text-xs font-medium">Discover</span>
          </Link>
          <Link href="/messages" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
            <div className="h-6 w-6 flex items-center justify-center">💬</div>
            <span className="text-xs font-medium">Messages</span>
          </Link>
          <Link href={`/profile/${user?.uid}`} className="flex flex-col items-center gap-1 text-blue-600">
            <Avatar className="h-6 w-6">
              <AvatarFallback className="text-xs bg-blue-600 text-white">ME</AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium">Profile</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}

