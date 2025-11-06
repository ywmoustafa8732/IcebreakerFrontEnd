"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Edit, MessageCircle, Heart, Send, Calendar, GraduationCap, MapPin } from "lucide-react";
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
        const response = await fetch(`/api/posts?userId=${params.userId}`);
        if (response.ok) {
          const data = await response.json();
          setPosts(data.posts || []);
        }
      } catch (error) {
        console.error("Failed to fetch posts:", error);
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
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          content: newPost
        })
      });

      if (response.ok) {
        const data = await response.json();
        setPosts([data.post, ...posts]);
        setNewPost("");
        toast({
          title: "Post created!",
          description: "Your research post has been shared"
        });
      } else {
        throw new Error("Failed to create post");
      }
    } catch (error) {
      console.error("Error creating post:", error);
      toast({
        title: "Failed to create post",
        description: "Please try again",
        variant: "destructive"
      });
    } finally {
      setPosting(false);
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
                {profile.school && (
                  <Badge variant="secondary" className="flex items-center gap-1">
                    <GraduationCap className="h-3 w-3" />
                    {profile.school}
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
                <Textarea
                  placeholder="Share your research updates, findings, or ideas..."
                  value={newPost}
                  onChange={(e) => setNewPost(e.target.value)}
                  rows={3}
                  className="resize-none"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={handleCreatePost}
                  disabled={!newPost.trim() || posting}
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Send className="mr-2 h-4 w-4" />
                  {posting ? "Posting..." : "Post"}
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
              {posts.map((post) => (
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
                    </div>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap mb-4">
                      {post.content}
                    </p>
                    <div className="flex items-center gap-6 text-muted-foreground border-t border-border pt-3">
                      <button className="flex items-center gap-2 hover:text-red-600 transition-colors">
                        <Heart className="h-4 w-4" />
                        <span className="text-xs">{post.likes}</span>
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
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

