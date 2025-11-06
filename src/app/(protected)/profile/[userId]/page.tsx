"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Edit, MessageCircle, Heart, Send, Calendar, GraduationCap, Image as ImageIcon, X, MessageSquare } from "lucide-react";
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

type ProfileViewPageProps = {
  params: { userId: string };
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

  const isOwnProfile = user?.uid === params.userId;

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/profile?userId=${params.userId}`);
        if (response.ok) {
          const data = await response.json();
          setProfile(data.profile);
        }
      } catch (error) {
        console.error("Failed to fetch profile:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [params.userId]);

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
        setPosts([data.post, ...posts]);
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
        // Remove post from local state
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
            {isOwnProfile && (
              <Button variant="outline" size="sm" asChild>
                <Link href="/profile/edit">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Link>
              </Button>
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
          </CardContent>
        </Card>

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
        <div className="space-y-4">
          <h3 className="font-semibold text-lg">
            {isOwnProfile ? "Your Posts" : "Posts"}
          </h3>
          
          {loadingPosts ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-6">
                    <div className="space-y-3">
                      <div className="h-4 bg-muted rounded w-3/4" />
                      <div className="h-4 bg-muted rounded w-full" />
                      <div className="h-4 bg-muted rounded w-5/6" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <p className="text-sm text-muted-foreground">
                  {isOwnProfile ? "You haven't shared any research posts yet" : "No posts yet"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => {
                const hasLiked = post.likedBy?.includes(user?.uid || "");
                const isCommenting = commentingOnPost === post.id;
                
                return (
                  <Card key={post.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start gap-3 mb-4">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={post.userProfilePicture} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                            {post.userName?.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <h4 className="font-semibold text-sm">{post.userName}</h4>
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(post.timestamp), { addSuffix: true })}
                          </p>
                        </div>
                        {isOwnProfile && (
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
                      
                      <p className="text-sm leading-relaxed whitespace-pre-wrap mb-4">
                        {post.content}
                      </p>

                      {/* Post Image */}
                      {post.imageUrl && (
                        <img
                          src={post.imageUrl}
                          alt="Post"
                          className="rounded-lg w-full mb-4 max-h-96 object-cover"
                        />
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-6 text-muted-foreground border-t border-border pt-3">
                        <button
                          onClick={() => handleLike(post.id)}
                          className={`flex items-center gap-2 transition-colors ${
                            hasLiked ? "text-red-600" : "hover:text-red-600"
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${hasLiked ? "fill-current" : ""}`} />
                          <span className="text-xs">{post.likes || 0}</span>
                        </button>
                        <button
                          onClick={() => setCommentingOnPost(isCommenting ? null : post.id)}
                          className="flex items-center gap-2 hover:text-blue-600 transition-colors"
                        >
                          <MessageSquare className="h-4 w-4" />
                          <span className="text-xs">{post.comments?.length || 0}</span>
                        </button>
                      </div>

                      {/* Comments Section */}
                      {post.comments && post.comments.length > 0 && (
                        <div className="mt-4 space-y-3 border-t border-border pt-4">
                          {post.comments.map((comment) => (
                            <div key={comment.id} className="flex gap-2">
                              <Avatar className="h-6 w-6 flex-shrink-0">
                                <AvatarImage src={comment.userProfilePicture} />
                                <AvatarFallback className="text-xs bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                                  {comment.userName?.substring(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 bg-muted rounded-lg px-3 py-2">
                                <p className="font-semibold text-xs">{comment.userName}</p>
                                <p className="text-sm">{comment.content}</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {formatDistanceToNow(new Date(comment.timestamp), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Comment Input */}
                      {isCommenting && (
                        <div className="mt-4 flex gap-2 items-start border-t border-border pt-4">
                          <Avatar className="h-8 w-8 flex-shrink-0">
                            <AvatarFallback className="text-xs bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                              {user?.email?.substring(0, 2).toUpperCase() || "ME"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 flex gap-2">
                            <input
                              type="text"
                              placeholder="Write a comment..."
                              value={newComment}
                              onChange={(e) => setNewComment(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  handleComment(post.id);
                                }
                              }}
                              className="flex-1 px-3 py-2 rounded-lg border border-input bg-background text-sm"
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
              })}
            </div>
          )}
        </div>
      </main>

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

