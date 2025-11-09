"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  Heart,
  MessageCircle,
  Bookmark,
  ArrowLeft,
  Send,
  Users,
  FileText,
  LogOut,
  Sparkles,
  X,
  Sun,
  Moon,
  Settings,
  UserPlus,
  UserCheck,
  UserX,
  Hourglass,
  Link2
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { signOut as firebaseSignOut } from "firebase/auth";
import { useTheme } from "next-themes";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useUnreadMessages } from "@/hooks/use-unread-messages";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { getFirebaseAuth } from "@/lib/firebase-client";
import type { UserProfile } from "@/types/profile";
import type { Post } from "@/types/post";
import { useTutorial } from "@/hooks/use-tutorial";
import { TutorialOverlay } from "@/components/tutorial/tutorial-overlay";

type LinkSummary = {
  id: string;
  createdAt: string | null;
  updatedAt?: string | null;
  otherUser: {
    userId: string;
    name: string;
    profilePictureUrl?: string | null;
    currentSchool?: string | null;
    educationLevel?: UserProfile["educationLevel"] | null;
    researchInterests: string[];
  };
};

type LinkRequest = {
  id: string;
  status: "pending" | "accepted" | "declined" | "cancelled";
  fromUserId: string;
  toUserId: string;
  message?: string | null;
  createdAt?: string;
  fromUserProfile: LinkSummary["otherUser"];
  toUserProfile: LinkSummary["otherUser"];
};

export default function DiscoverPage() {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const unreadMessages = useUnreadMessages();
  const unreadDisplay = unreadMessages > 99 ? "99+" : unreadMessages.toString();
  const hasUnread = unreadMessages > 0;
  const { step, completeStep, skipTutorial } = useTutorial(user?.uid);
  const [discoverOverlayDismissed, setDiscoverOverlayDismissed] = useState(true);
  const [postsOverlayDismissed, setPostsOverlayDismissed] = useState(true);
  const [themeMounted, setThemeMounted] = useState(false);
  
  // Tab state
  const [activeView, setActiveView] = useState<"linksFeed" | "discoverFeed">(
    () => (searchParams.get("view") === "discover" ? "discoverFeed" : "linksFeed")
  );
  const [activeTab, setActiveTab] = useState<"links" | "posts">("posts");
  
  // Links data
  const [links, setLinks] = useState<LinkSummary[]>([]);
  const [linksLoading, setLinksLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersVisible, setFiltersVisible] = useState(true);
  const [selectedInterest, setSelectedInterest] = useState("");
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);
  const [linksDialogOpen, setLinksDialogOpen] = useState(false);
  const [discoverProfiles, setDiscoverProfiles] = useState<UserProfile[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [incomingRequests, setIncomingRequests] = useState<LinkRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<LinkRequest[]>([]);
  const [requestLoadingMap, setRequestLoadingMap] = useState<Record<string, boolean>>({});
  const [sendingLinkIds, setSendingLinkIds] = useState<Record<string, boolean>>({});
  const [profileSummary, setProfileSummary] = useState<UserProfile | null>(null);
  const [profileSummaryLoading, setProfileSummaryLoading] = useState(true);
  
  // Posts data
  const [posts, setPosts] = useState<Post[]>([]);
  const [commentingOnPost, setCommentingOnPost] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  
  // Common state
  const [postsLoading, setPostsLoading] = useState(false);
  const [messageDialogProfile, setMessageDialogProfile] = useState<Partial<UserProfile> | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const tabParam = searchParams.get("tab");
   const viewParam = searchParams.get("view");
   const savedStorageKey = user ? `icebreaker:saved:${user.uid}` : null;

  useEffect(() => {
    setThemeMounted(true);
  }, []);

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

  useEffect(() => {
    const fetchProfileSummary = async () => {
      if (!user) {
        setProfileSummary(null);
        setProfileSummaryLoading(false);
        return;
      }

      setProfileSummaryLoading(true);
      try {
        const response = await fetch(`/api/profile?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          setProfileSummary(data.profile || null);
        } else {
          setProfileSummary(null);
        }
      } catch (error) {
        console.error("Failed to fetch profile summary:", error);
        setProfileSummary(null);
      } finally {
        setProfileSummaryLoading(false);
      }
    };

    fetchProfileSummary();
  }, [user]);

  useEffect(() => {
    if (tabParam === "posts") {
      setActiveTab("posts");
    } else if (tabParam === "links" || tabParam === "following" || tabParam === "people") {
      setActiveTab("links");
    }
  }, [tabParam]);

  useEffect(() => {
    if (viewParam === "discover") {
      setActiveView("discoverFeed");
    } else if (viewParam === "links") {
      setActiveView("linksFeed");
    }
  }, [viewParam]);

  const fetchLinks = useCallback(async () => {
    if (!user) {
      setLinks([]);
      return;
    }

    setLinksLoading(true);
    try {
      const response = await fetch(`/api/links?userId=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        const fetchedLinks: LinkSummary[] = data.links || [];
        setLinks(fetchedLinks);

        const normalizedCount = typeof data.total === "number" ? data.total : fetchedLinks.length;
        setProfileSummary((prev) => (prev ? { ...prev, linkCount: normalizedCount } : prev));
    } else {
        setLinks([]);
      }
    } catch (error) {
      console.error("Failed to fetch links:", error);
      setLinks([]);
    } finally {
      setLinksLoading(false);
    }
  }, [user]);

  const fetchRequests = useCallback(async () => {
    if (!user) {
      setIncomingRequests([]);
      setOutgoingRequests([]);
      return;
    }

    try {
      const [incomingRes, outgoingRes] = await Promise.all([
        fetch(`/api/links/requests?userId=${user.uid}&type=incoming`),
        fetch(`/api/links/requests?userId=${user.uid}&type=outgoing`)
      ]);

      if (incomingRes.ok) {
        const data = await incomingRes.json();
        setIncomingRequests(data.requests || []);
    } else {
        setIncomingRequests([]);
      }

      if (outgoingRes.ok) {
        const data = await outgoingRes.json();
        setOutgoingRequests(data.requests || []);
      } else {
        setOutgoingRequests([]);
      }
    } catch (error) {
      console.error("Failed to fetch link requests:", error);
      setIncomingRequests([]);
      setOutgoingRequests([]);
    }
  }, [user]);

  const fetchDiscoverProfiles = useCallback(async () => {
    if (!user) {
      setDiscoverProfiles([]);
      return;
    }

    setDiscoverLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery) params.append("search", searchQuery);
      const queryString = params.toString();
      const response = await fetch(`/api/profiles${queryString ? `?${queryString}` : ""}`);
        if (response.ok) {
          const data = await response.json();
        setDiscoverProfiles(data.profiles || []);
      } else {
        setDiscoverProfiles([]);
        }
      } catch (error) {
        console.error("Failed to fetch profiles:", error);
      setDiscoverProfiles([]);
      } finally {
      setDiscoverLoading(false);
    }
  }, [user, searchQuery]);

  useEffect(() => {
    fetchLinks();
    fetchRequests();
  }, [fetchLinks, fetchRequests]);

  useEffect(() => {
    if (activeView === "discoverFeed") {
      fetchDiscoverProfiles();
    }
  }, [activeView, fetchDiscoverProfiles]);

  const linkUserIds = useMemo(() => {
    const ids = new Set<string>();
    links.forEach((link) => ids.add(link.otherUser.userId));
    if (user?.uid) {
      ids.add(user.uid);
    }
    return ids;
  }, [links, user?.uid]);

  const outgoingMap = useMemo(() => {
    return new Map(outgoingRequests.map((request) => [request.toUserId, request]));
  }, [outgoingRequests]);

  const incomingMap = useMemo(() => {
    return new Map(incomingRequests.map((request) => [request.fromUserId, request]));
  }, [incomingRequests]);

  const filteredLinks = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    const normalizedInterest = selectedInterest.trim().toLowerCase();

    return links.filter(({ otherUser }) => {
      const { name, currentSchool, researchInterests } = otherUser;
      const interests = researchInterests || [];

      const matchesInterest = normalizedInterest
        ? interests.some((interest) => interest.toLowerCase().includes(normalizedInterest))
        : true;

      const matchesSearch = normalizedSearch
        ? (name || "").toLowerCase().includes(normalizedSearch) ||
          (currentSchool || "").toLowerCase().includes(normalizedSearch)
        : true;

      return matchesInterest && matchesSearch;
    });
  }, [links, searchQuery, selectedInterest]);

  const filteredPosts = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return posts
      .filter((post) => linkUserIds.has(post.userId))
      .filter((post) => {
        if (!normalizedSearch) return true;
        const content = (post.content || "").toLowerCase();
        const author = (post.userName || "").toLowerCase();
        return author.includes(normalizedSearch) || content.includes(normalizedSearch);
      });
  }, [posts, linkUserIds, searchQuery]);

  const suggestedProfiles = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();

    return discoverProfiles.filter((profile) => {
      if (profile.userId === user?.uid) return false;
      if (linkUserIds.has(profile.userId)) return false;
      if (outgoingMap.has(profile.userId)) return false;
      if (incomingMap.has(profile.userId)) return false;

      if (!normalizedSearch) return true;

      const haystack = `${profile.name} ${profile.currentSchool ?? ""} ${profile.educationLevel ?? ""}`
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [discoverProfiles, linkUserIds, outgoingMap, incomingMap, searchQuery, user?.uid]);

  const linkCount = profileSummary?.linkCount ?? links.length;

  const setRequestLoading = useCallback((requestId: string, loading: boolean) => {
    setRequestLoadingMap((prev) => {
      if (prev[requestId] === loading) return prev;
      const next = { ...prev };
      if (loading) {
        next[requestId] = true;
      } else {
        delete next[requestId];
      }
      return next;
    });
  }, []);

  const setSendingLinkLoading = useCallback((targetUserId: string, loading: boolean) => {
    setSendingLinkIds((prev) => {
      if (prev[targetUserId] === loading) return prev;
      const next = { ...prev };
      if (loading) {
        next[targetUserId] = true;
      } else {
        delete next[targetUserId];
      }
      return next;
    });
  }, []);

  const updateQuery = useCallback(
    (view: "linksFeed" | "discoverFeed", tab: "links" | "posts") => {
      const params = new URLSearchParams();
      params.set("view", view === "discoverFeed" ? "discover" : "links");
      params.set("tab", tab === "posts" ? "posts" : "links");
      const query = params.toString();
      router.replace(`/discover?${query}`);
    },
    [router]
  );

  const handleViewChange = useCallback(
    (view: "linksFeed" | "discoverFeed") => {
      setActiveView(view);
      if (view === "discoverFeed") {
        setActiveTab("links");
        updateQuery(view, "links");
      } else {
        updateQuery(view, activeTab);
      }
    },
    [activeTab, updateQuery]
  );

  const handleTabChange = useCallback(
    (tab: "links" | "posts") => {
      setActiveTab(tab);
      updateQuery(activeView, tab);
    },
    [activeView, updateQuery]
  );

  const handleSendLinkRequest = useCallback(
    async (targetUserId: string) => {
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Sign in to send connection requests.",
          variant: "destructive"
        });
        return;
      }

      setSendingLinkLoading(targetUserId, true);
      try {
        const response = await fetch("/api/links/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fromUserId: user.uid, toUserId: targetUserId })
        });

        if (response.ok) {
          toast({
            title: "Request sent",
            description: "The user will be notified of your connection request."
          });
          await fetchRequests();
        } else {
          const data = await response.json();
          toast({
            title: "Unable to send request",
            description: data.error || "Please try again later.",
            variant: "destructive"
          });

          if (response.status === 409) {
            await fetchRequests();
          }
        }
      } catch (error) {
        console.error("Failed to send link request:", error);
        toast({
          title: "Failed to send request",
          description: "Please check your connection and try again.",
          variant: "destructive"
        });
      } finally {
        setSendingLinkLoading(targetUserId, false);
      }
    },
    [fetchRequests, setSendingLinkLoading, toast, user]
  );

  const handleAcceptRequest = useCallback(
    async (requestId: string) => {
      if (!user) return;

      setRequestLoading(requestId, true);
      try {
        const response = await fetch("/api/links/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId, userId: user.uid })
        });

        if (response.ok) {
          toast({
            title: "Connection added",
            description: "You are now linked."
          });
          await Promise.all([fetchLinks(), fetchRequests()]);
        } else {
          const data = await response.json();
          toast({
            title: "Unable to accept",
            description: data.error || "Please try again later.",
            variant: "destructive"
          });
        }
      } catch (error) {
        console.error("Failed to accept request:", error);
        toast({
          title: "Failed to accept",
          description: "Please check your connection and try again.",
          variant: "destructive"
        });
      } finally {
        setRequestLoading(requestId, false);
      }
    },
    [fetchLinks, fetchRequests, setRequestLoading, toast, user]
  );

  const handleDeclineRequest = useCallback(
    async (requestId: string) => {
      if (!user) return;

      setRequestLoading(requestId, true);
      try {
        const response = await fetch("/api/links/decline", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId, userId: user.uid })
        });

        if (response.ok) {
          toast({
            title: "Request declined",
            description: "The request has been declined."
          });
          await fetchRequests();
        } else {
          const data = await response.json();
          toast({
            title: "Unable to decline",
            description: data.error || "Please try again later.",
            variant: "destructive"
          });
        }
      } catch (error) {
        console.error("Failed to decline request:", error);
        toast({
          title: "Failed to decline",
          description: "Please check your connection and try again.",
          variant: "destructive"
        });
      } finally {
        setRequestLoading(requestId, false);
      }
    },
    [fetchRequests, setRequestLoading, toast, user]
  );

  const handleCancelRequest = useCallback(
    async (requestId: string) => {
      if (!user) return;

      setRequestLoading(requestId, true);
      try {
        const response = await fetch("/api/links/decline", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId, userId: user.uid })
        });

        if (response.ok) {
          toast({
            title: "Request cancelled",
            description: "Your connection request has been cancelled."
          });
          await fetchRequests();
        } else {
          const data = await response.json();
          toast({
            title: "Unable to cancel",
            description: data.error || "Please try again later.",
            variant: "destructive"
          });
        }
      } catch (error) {
        console.error("Failed to cancel request:", error);
        toast({
          title: "Failed to cancel",
          description: "Please check your connection and try again.",
          variant: "destructive"
        });
      } finally {
        setRequestLoading(requestId, false);
      }
    },
    [fetchRequests, setRequestLoading, toast, user]
  );

  const stats = [
    { label: "Posts", value: posts.length },
    { label: "Links", value: linkCount },
    { label: "Interests", value: profileSummary?.researchInterests?.length ?? 0 }
  ];

  const interestPreview = (profileSummary?.researchInterests || []).slice(0, 4);
  const profileDisplayName = profileSummary?.name || user?.displayName || user?.email || "Your profile";
  const profileSubtitle =
    profileSummary?.currentSchool ||
    profileSummary?.educationLevel?.replace(/_/g, " ") ||
    user?.email ||
    "";

  useEffect(() => {
    if (step === "discover") {
      setDiscoverOverlayDismissed(false);
      setActiveTab("links");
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
  const isDarkMode = (resolvedTheme ?? theme) === "dark";

  // Fetch posts for Posts tab
  useEffect(() => {
    const fetchPosts = async () => {
      if (!user || activeTab !== "posts" || activeView !== "linksFeed") return;

      setPostsLoading(true);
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
        setPostsLoading(false);
      }
    };

    fetchPosts();
  }, [user, activeTab, activeView]);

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

  const handleToggleSave = (postId: string) => {
    if (!user) {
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
        setPosts((prev) =>
          prev.map((post) =>
            post.id === postId
              ? { ...post, comments: [...post.comments, data.comment] }
              : post
          )
        );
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

      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: post.comments.filter((comment) => comment.id !== commentId)
              }
            : post
        )
      );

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
        setPosts((prev) => prev.filter((post) => post.id !== postId));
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

  const renderLinksTab = () => (
    <div className="space-y-6">
      {filtersVisible ? (
        <div className="rounded-lg border border-border/60 bg-card/80 px-4 py-3 shadow-sm backdrop-blur">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-foreground">Filter links</p>
              <p className="text-xs text-muted-foreground">Use interests to narrow down your network.</p>
            </div>
            <div className="flex items-center gap-2">
              {selectedInterest && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedInterest("")}
                  className="h-7 px-3 text-xs"
                >
                  Clear
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setFiltersVisible(false)}
                className="h-8 w-8 rounded-full"
              >
                <X className="h-4 w-4" />
                <span className="sr-only">Hide filters</span>
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={!selectedInterest ? "default" : "outline"}
              onClick={() => setSelectedInterest("")}
            >
              All interests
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
        </div>
      ) : (
        <Button variant="outline" size="sm" onClick={() => setFiltersVisible(true)} className="self-start">
          Show filters
        </Button>
      )}

      {linksLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <Card key={`links-skeleton-${item}`} className="animate-pulse rounded-2xl border border-border/50 bg-card/80">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-full bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/3 rounded bg-muted" />
                    <div className="h-3 w-1/4 rounded bg-muted" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 rounded bg-muted" />
                  <div className="h-3 w-5/6 rounded bg-muted" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredLinks.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Users className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-semibold">No links yet</h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              Accepted links will appear here once you both confirm a request.
            </p>
            <Button variant="outline" className="mt-4" onClick={() => handleViewChange("discoverFeed")}
            >
              Find people to link with
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {filteredLinks.map((link) => (
            <Card
              key={link.id}
              className="rounded-2xl border border-border/60 bg-card/95 shadow-sm transition-all hover:-translate-y-[2px] hover:shadow-lg"
            >
              <CardContent className="flex flex-col gap-5 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex flex-1 items-start gap-4">
                    <Link href={`/profile/${link.otherUser.userId}`} className="shrink-0">
                      <Avatar className="h-16 w-16 border border-border/60 shadow-sm">
                        <AvatarImage src={link.otherUser.profilePictureUrl ?? undefined} alt={link.otherUser.name} />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                          {link.otherUser.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </Link>
                    <div className="min-w-0 space-y-2">
                      <Link href={`/profile/${link.otherUser.userId}`} className="block hover:underline">
                        <h3 className="truncate text-xl font-semibold text-foreground">{link.otherUser.name}</h3>
                      </Link>
                      {link.otherUser.currentSchool && (
                        <p className="text-sm text-muted-foreground">{link.otherUser.currentSchool}</p>
                      )}
                      {link.otherUser.educationLevel && (
                        <p className="text-xs uppercase tracking-wide text-muted-foreground">
                          {link.otherUser.educationLevel.replace(/_/g, " ")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <Button size="sm" variant="outline" asChild className="flex-1 sm:flex-none">
                      <Link href={`/profile/${link.otherUser.userId}`}>View profile</Link>
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 sm:flex-none"
                      onClick={() =>
                        setMessageDialogProfile({
                          userId: link.otherUser.userId,
                          name: link.otherUser.name,
                          profilePictureUrl: link.otherUser.profilePictureUrl ?? undefined,
                          currentSchool: link.otherUser.currentSchool ?? "",
                          educationLevel: link.otherUser.educationLevel ?? "other",
                          graduationYear: profileSummary?.graduationYear ?? new Date().getFullYear(),
                          researchInterests: link.otherUser.researchInterests ?? [],
                          email: "",
                          isPublic: true
                        })
                      }
                    >
                      Message
                    </Button>
                  </div>
                </div>
                {link.otherUser.researchInterests?.length ? (
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    {link.otherUser.researchInterests.slice(0, 6).map((interest) => (
                      <Badge key={`${link.id}-${interest}`} variant="outline">
                        #{interest.toLowerCase().replace(/\s+/g, "")}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const renderLinksPostsTab = () => {
    if (postsLoading) {
      return (
        <div className="space-y-6">
          {[1, 2, 3].map((item) => (
            <Card key={`posts-skeleton-${item}`} className="animate-pulse rounded-2xl border border-border/50 bg-card/80 p-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-1/4 rounded bg-muted" />
                  <div className="h-2 w-1/6 rounded bg-muted" />
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-3 rounded bg-muted" />
                <div className="h-3 w-5/6 rounded bg-muted" />
              </div>
            </Card>
          ))}
        </div>
      );
    }

    if (filteredPosts.length === 0) {
      return (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
            <h3 className="mb-2 text-lg font-semibold">No posts yet</h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              When your links share updates, they'll appear here.
            </p>
          </CardContent>
        </Card>
      );
    }

    return (
      <div className="space-y-6">
        {filteredPosts.map((post) => {
          const isLiked = post.likedBy.includes(user?.uid || "");
          const isSaved = savedPostIds.includes(post.id);

          return (
            <Card key={post.id} className="rounded-2xl border border-border/60 bg-card/95 shadow-sm">
              <CardContent className="space-y-6 p-7">
                <div className="flex items-start gap-4">
                  <Link href={`/profile/${post.userId}`}>
                    <Avatar className="h-12 w-12 border border-border/60">
                      <AvatarImage src={post.userProfilePicture} alt={post.userName} />
                      <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                        {post.userName?.substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <div className="flex-1">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <Link href={`/profile/${post.userId}`} className="hover:underline">
                          <p className="text-lg font-semibold text-foreground">{post.userName}</p>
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
                  </div>
                </div>

                <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-muted-foreground">
                  {post.content}
                </p>

                {post.imageUrl && (
                  <div className="overflow-hidden rounded-xl border border-border/60">
                    <img src={post.imageUrl} alt="Post image" className="h-auto w-full max-h-96 object-cover" />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 border-t border-border/60 pt-4 text-sm text-muted-foreground">
                  <button
                    onClick={() => handleLike(post.id)}
                    aria-pressed={isLiked}
                    className={`group flex items-center gap-2 rounded-md px-3 py-2 transition-colors ${
                      isLiked ? "text-red-600" : "hover:bg-muted/50"
                    }`}
                  >
                    <Heart
                      className={`h-5 w-5 transition-all ${
                        isLiked ? "scale-105 fill-current" : "group-hover:text-red-600"
                      }`}
                    />
                    <span className="font-medium">{isLiked ? "Liked" : "Like"}</span>
                    <span>{post.likes}</span>
                  </button>
                  <button
                    onClick={() => setCommentingOnPost(commentingOnPost === post.id ? null : post.id)}
                    className="flex items-center gap-2 rounded-md px-3 py-2 transition-colors hover:bg-muted/50"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span className="font-medium">Comment</span>
                    <span>{post.comments.length}</span>
                  </button>
                  <button
                    onClick={() => handleToggleSave(post.id)}
                    aria-pressed={isSaved}
                    className={`group flex items-center gap-2 rounded-md px-3 py-2 transition-colors ${
                      isSaved ? "text-primary" : "hover:bg-muted/50"
                    }`}
                  >
                    <Bookmark
                      className={`h-5 w-5 transition-all ${
                        isSaved ? "fill-current" : "group-hover:text-primary"
                      }`}
                    />
                    <span className="font-medium">{isSaved ? "Saved" : "Save"}</span>
                  </button>
                </div>

                {post.comments.length > 0 && (
                  <div className="space-y-4 border-t border-border/60 pt-4">
                    {post.comments.map((comment, idx) => {
                      const key = comment.id || `${post.id}-comment-${idx}`;
                      const canDeleteComment = comment.userId === user?.uid && comment.id;

                      return (
                        <div key={key} className="flex gap-3">
                          <Link href={`/profile/${comment.userId}`}>
                            <Avatar className="h-8 w-8 border border-border/60">
                              <AvatarImage src={comment.userProfilePicture} alt={comment.userName} />
                              <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                                {comment.userName?.substring(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                          </Link>
                          <div className="flex-1 rounded-2xl bg-muted/60 px-4 py-3">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <Link href={`/profile/${comment.userId}`} className="hover:underline">
                                  <p className="text-sm font-semibold text-foreground">{comment.userName}</p>
                                </Link>
                                <p className="text-sm text-muted-foreground whitespace-pre-line break-words">
                                  {comment.content}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {formatDistanceToNow(new Date(comment.timestamp), { addSuffix: true })}
                                </p>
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

                {commentingOnPost === post.id && (
                  <div className="border-t border-border/60 pt-4">
                    <div className="flex gap-3">
                      <Avatar className="h-8 w-8 border border-border/60">
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs">
                          {user?.email?.substring(0, 2).toUpperCase() ?? "ME"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-1 items-center gap-2">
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
                        <Button size="sm" onClick={() => handleComment(post.id)} disabled={!newComment.trim()}>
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
    );
  };

  const renderLinksFeedSection = () => (activeTab === "links" ? renderLinksTab() : renderLinksPostsTab());

  const renderDiscoverFeedSection = () => (
    <div className="space-y-8">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Incoming requests</h3>
          {incomingRequests.length > 0 && (
            <span className="text-xs text-muted-foreground">{incomingRequests.length}</span>
          )}
        </div>
        {incomingRequests.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-3">
                <Hourglass className="h-4 w-4" />
                <span>No pending requests right now.</span>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {incomingRequests.map((request) => {
              const profile = request.fromUserProfile;
              return (
                <Card key={request.id} className="border border-border/60 bg-card/95 shadow-sm">
                  <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-1 items-start gap-3">
                      <Avatar className="h-12 w-12 border border-border/60">
                        <AvatarImage src={profile.profilePictureUrl ?? undefined} alt={profile.name} />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                          {profile.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground">{profile.name}</p>
                        {profile.currentSchool && (
                          <p className="text-sm text-muted-foreground">{profile.currentSchool}</p>
                        )}
                        {request.message && (
                          <p className="text-xs text-muted-foreground italic">"{request.message}"</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Requested {request.createdAt ? formatDistanceToNow(new Date(request.createdAt), { addSuffix: true }) : "recently"}
                        </p>
                      </div>
                    </div>
                    <div className="flex w-full gap-2 sm:w-auto">
                      <Button
                        size="sm"
                        onClick={() => handleAcceptRequest(request.id)}
                        disabled={!!requestLoadingMap[request.id]}
                        className="flex-1 sm:flex-none"
                      >
                        <UserCheck className="mr-2 h-4 w-4" />
                        Accept
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeclineRequest(request.id)}
                        disabled={!!requestLoadingMap[request.id]}
                        className="flex-1 sm:flex-none"
                      >
                        <UserX className="mr-2 h-4 w-4" />
                        Decline
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Sent requests</h3>
          {outgoingRequests.length > 0 && (
            <span className="text-xs text-muted-foreground">{outgoingRequests.length}</span>
          )}
        </div>
        {outgoingRequests.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-3">
                <Hourglass className="h-4 w-4" />
                <span>You haven't sent any requests yet.</span>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {outgoingRequests.map((request) => {
              const profile = request.toUserProfile;
              return (
                <Card key={request.id} className="border border-border/60 bg-card/95 shadow-sm">
                  <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-1 items-start gap-3">
                      <Avatar className="h-12 w-12 border border-border/60">
                        <AvatarImage src={profile.profilePictureUrl ?? undefined} alt={profile.name} />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                          {profile.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="space-y-1">
                        <p className="font-semibold text-foreground">{profile.name}</p>
                        {profile.currentSchool && (
                          <p className="text-sm text-muted-foreground">{profile.currentSchool}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Sent {request.createdAt ? formatDistanceToNow(new Date(request.createdAt), { addSuffix: true }) : "recently"}
                        </p>
                      </div>
                    </div>
                    <div className="flex w-full items-center justify-between gap-2 sm:w-auto">
                      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                        <Hourglass className="h-4 w-4" />
                        Pending
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelRequest(request.id)}
                        disabled={!!requestLoadingMap[request.id]}
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Suggested links</h3>
          {suggestedProfiles.length > 0 && (
            <span className="text-xs text-muted-foreground">{suggestedProfiles.length}</span>
          )}
        </div>
        {discoverLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <Card key={`suggestion-skeleton-${item}`} className="animate-pulse rounded-2xl border border-border/50 bg-card/80">
                <CardContent className="space-y-4 p-6">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-full bg-muted" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-1/3 rounded bg-muted" />
                      <div className="h-3 w-1/4 rounded bg-muted" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-3 rounded bg-muted" />
                    <div className="h-3 w-5/6 rounded bg-muted" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : suggestedProfiles.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-3">
                <Sparkles className="h-4 w-4" />
                <span>No new suggestions right now. Check back later!</span>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {suggestedProfiles.map((profile) => (
              <Card key={profile.userId} className="rounded-2xl border border-border/60 bg-card/95 shadow-sm">
                <CardContent className="flex flex-col gap-6 p-6">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex flex-1 items-start gap-4">
                      <Link href={`/profile/${profile.userId}`} className="shrink-0">
                        <Avatar className="h-16 w-16 border border-border/60 shadow-sm">
                          <AvatarImage src={profile.profilePictureUrl ?? undefined} alt={profile.name} />
                          <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                            {profile.name?.substring(0, 2).toUpperCase() || "??"}
                          </AvatarFallback>
                        </Avatar>
                      </Link>
                      <div className="min-w-0 space-y-2">
                        <Link href={`/profile/${profile.userId}`} className="block hover:underline">
                          <h3 className="truncate text-lg font-semibold text-foreground">{profile.name}</h3>
                        </Link>
                        {profile.currentSchool && (
                          <p className="text-sm text-muted-foreground">{profile.currentSchool}</p>
                        )}
                        {profile.educationLevel && (
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">
                            {profile.educationLevel.replace(/_/g, " ")}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex w-full gap-2 sm:w-auto">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSendLinkRequest(profile.userId)}
                        disabled={!!sendingLinkIds[profile.userId]}
                        className="flex-1 sm:flex-none"
                      >
                        {sendingLinkIds[profile.userId] ? (
                          <>
                            <Hourglass className="mr-2 h-4 w-4 animate-pulse" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <UserPlus className="mr-2 h-4 w-4" />
                            Connect
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                  {profile.researchInterests?.length ? (
                    <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                      {profile.researchInterests.slice(0, 6).map((interest) => (
                        <Badge key={`${profile.userId}-${interest}`} variant="outline">
                          #{interest.toLowerCase().replace(/\s+/g, "")}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Instagram/LinkedIn Style Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-lg">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* Logo */}
            <Link href="/intro" className="flex items-center gap-2 text-primary">
              <Sparkles className="h-6 w-6" />
              <span className="hidden text-xl font-semibold sm:block">IceBreaker</span>
            </Link>

            {/* Search Bar */}
            <div className="relative flex-1 md:max-w-xl">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={activeView === "linksFeed" && activeTab === "links" ? "Search your links..." : "Search posts..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="border-none bg-muted/60 pl-9"
              />
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2 md:justify-end">
              {activeView === "linksFeed" && activeTab === "links" && !filtersVisible && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFiltersVisible(true)}
                  className="hidden md:inline-flex"
                >
                  Show Filters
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

          {/* Placeholder for spacing below header */}
          <div className="pb-1" />
          </div>
      </header>

      {/* Feed Content */}
      <main className="mx-auto flex w-full max-w-[1340px] flex-col gap-8 px-6 pb-16 pt-8 xl:grid xl:grid-cols-12 xl:items-start xl:gap-10">
        <aside className="hidden xl:block xl:col-span-3">
          <div className="sticky top-28 space-y-5">
            <Card className="border border-border/60 bg-card/90 shadow-sm">
              <CardContent className="space-y-5 p-5">
                {profileSummaryLoading ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-full bg-muted animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-1/2 rounded bg-muted animate-pulse" />
                        <div className="h-3 w-1/3 rounded bg-muted animate-pulse" />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[1, 2, 3].map((item) => (
                        <div
                          key={item}
                          className="space-y-2 rounded-lg border border-border/40 bg-muted/20 px-4 py-3"
                        >
                          <div className="h-4 w-1/3 rounded bg-muted animate-pulse" />
                          <div className="h-3 w-1/2 rounded bg-muted animate-pulse" />
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4].map((item) => (
                        <div key={item} className="h-6 w-16 rounded-full bg-muted animate-pulse" />
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 border border-border/60">
                        <AvatarImage src={profileSummary?.profilePictureUrl ?? undefined} alt={profileDisplayName} />
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                          {profileDisplayName.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{profileDisplayName}</p>
                        {profileSubtitle ? (
                          <p className="truncate text-xs text-muted-foreground">{profileSubtitle}</p>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-center text-xs uppercase tracking-wide text-muted-foreground">
                      {stats.map((stat) => {
                        const content = (
                          <>
                            <span className="block text-lg font-semibold text-foreground">{stat.value}</span>
                            <span>{stat.label}</span>
                          </>
                        );

                        if (stat.label === "Links") {
                          return (
            <button
                              key={stat.label}
                              type="button"
                              onClick={() => setLinksDialogOpen(true)}
                              className="rounded-lg border border-border/40 bg-muted/30 px-4 py-3 text-center shadow-sm transition-colors hover:border-border hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
                            >
                              {content}
                            </button>
                          );
                        }

                        return (
                          <div
                            key={stat.label}
                            className="rounded-lg border border-border/40 bg-muted/30 px-4 py-3 shadow-sm"
                          >
                            {content}
                          </div>
                        );
                      })}
                    </div>

                    {interestPreview.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Key interests
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {interestPreview.map((interest) => (
                            <Badge
                              key={interest}
                              variant="secondary"
                              className="max-w-full break-words bg-muted px-2 py-1 text-xs leading-snug"
                            >
                              #{interest.toLowerCase().replace(/\s+/g, "")}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="border border-border/60 bg-card/90 shadow-sm">
              <CardContent className="space-y-5 p-5">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Quick Actions
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Manage your workspace and jump to key tools.
                  </p>
                </div>

                <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Settings className="h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-semibold text-foreground">Appearance</p>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Toggle between light and dark modes.
                      </p>
                    </div>
                    {themeMounted && (
                      <div className="flex items-center gap-2">
                        <Sun className={`h-4 w-4 ${!isDarkMode ? "text-primary" : "text-muted-foreground"}`} />
                        <Switch
                          checked={isDarkMode}
                          onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                          aria-label="Toggle dark mode"
                        />
                        <Moon className={`h-4 w-4 ${isDarkMode ? "text-primary" : "text-muted-foreground"}`} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <Link href={`/profile/${user?.uid}`}>Open Profile</Link>
                  </Button>
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <Link href="/new">Go to Email Generation</Link>
                  </Button>
                </div>

                <Button
                  variant="outline"
                  className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={handleSignOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </Button>
              </CardContent>
            </Card>

            {selectedInterest && activeTab === "links" && (
              <Card className="border border-border/60 bg-card/90 shadow-sm">
                <CardContent className="p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">Active Filter</h3>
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
          </div>
        </aside>

        <section
          className="flex-1 xl:col-span-6 xl:max-h-[calc(100vh-180px)] xl:overflow-y-auto xl:pr-6"
          aria-label="Networking feed"
        >
          <div className="flex flex-col gap-8 pb-12">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card/80 p-1 shadow-sm">
                  <button
                    onClick={() => handleViewChange("linksFeed")}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      activeView === "linksFeed"
                        ? "bg-primary text-primary-foreground shadow"
                        : "text-muted-foreground hover:bg-muted/70"
                    }`}
                  >
                    <Link2 className="h-4 w-4" />
                    Links Feed
            </button>
            <button
                    onClick={() => handleViewChange("discoverFeed")}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                      activeView === "discoverFeed"
                        ? "bg-primary text-primary-foreground shadow"
                        : "text-muted-foreground hover:bg-muted/70"
                    }`}
                  >
                    <UserPlus className="h-4 w-4" />
                    Discover Feed
                  </button>
                </div>
                {activeView === "linksFeed" && (
                  <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card/80 p-1 shadow-sm">
                    <button
                      onClick={() => handleTabChange("links")}
                      className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                        activeTab === "links"
                          ? "bg-primary text-primary-foreground shadow"
                          : "text-muted-foreground hover:bg-muted/70"
                      }`}
                    >
                      <Users className="h-4 w-4" />
                      Links
                    </button>
                    <button
                      onClick={() => handleTabChange("posts")}
                      className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === "posts"
                          ? "bg-primary text-primary-foreground shadow"
                          : "text-muted-foreground hover:bg-muted/70"
              }`}
            >
                      <FileText className="h-4 w-4" />
                      Posts
            </button>
                  </div>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {activeView === "linksFeed"
                  ? activeTab === "posts"
                    ? "Updates from the people you're linked with."
                    : "Browse everyone you've linked with."
                  : "Review pending requests and discover new researchers to link with."}
              </p>
          </div>

            {activeView === "linksFeed" ? renderLinksFeedSection() : renderDiscoverFeedSection()}
          </div>
        </section>

        <aside className="hidden xl:block xl:col-span-3">
          <div className="sticky top-28 space-y-5">
            <Card className="border border-border/60 bg-card/90 shadow-sm">
              <CardContent className="space-y-5 p-5">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Quick Actions
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Manage your workspace and jump to key tools.
                  </p>
                </div>

                <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Settings className="h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-semibold text-foreground">Appearance</p>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Toggle between light and dark modes.
                      </p>
                    </div>
                    {themeMounted && (
                      <div className="flex items-center gap-2">
                        <Sun className={`h-4 w-4 ${!isDarkMode ? "text-primary" : "text-muted-foreground"}`} />
                        <Switch
                          checked={isDarkMode}
                          onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                          aria-label="Toggle dark mode"
                        />
                        <Moon className={`h-4 w-4 ${isDarkMode ? "text-primary" : "text-muted-foreground"}`} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <Link href={`/profile/${user?.uid}`}>Open Profile</Link>
                  </Button>
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <Link href="/new">Go to Email Generation</Link>
                  </Button>
                </div>

                <Button
                  variant="outline"
                  className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={handleSignOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </Button>
              </CardContent>
            </Card>

            {selectedInterest && activeTab === "links" && (
              <Card className="border border-border/60 bg-card/90 shadow-sm">
                <CardContent className="p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-foreground">Active Filter</h3>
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
          </div>
        </aside>
      </main>

      <Dialog open={linksDialogOpen} onOpenChange={setLinksDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Links ({linkCount})</DialogTitle>
            <p className="text-sm text-muted-foreground">
              A snapshot of everyone you're connected with. Start a conversation or review their profile.
            </p>
          </DialogHeader>
          {linksLoading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={`links-skeleton-${item}`}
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
              <p>You haven't accepted any links yet. Head to Discover to send or accept requests.</p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setLinksDialogOpen(false);
                  handleViewChange("discoverFeed");
                }}
              >
                Open Discover Feed
              </Button>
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
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setLinksDialogOpen(false);
                        setMessageDialogProfile({
                          userId: link.otherUser.userId,
                          name: link.otherUser.name,
                          profilePictureUrl: link.otherUser.profilePictureUrl ?? undefined,
                          currentSchool: link.otherUser.currentSchool ?? "",
                          educationLevel: link.otherUser.educationLevel ?? "other",
                          graduationYear: profileSummary?.graduationYear ?? new Date().getFullYear(),
                          researchInterests: link.otherUser.researchInterests ?? [],
                          email: "",
                          isPublic: true
                        });
                      }}
                    >
                      Message
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
 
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
      {showDiscoverTutorial ? (
        <TutorialOverlay
          stepLabel="Step 3 of 5"
          title="Discover people to connect with"
          description={
            <div className="space-y-3">
              <p>
                Use the search bar, filters, and Following tab to find professionals that match your goals. Tap a profile to view their details or start a message.
              </p>
              <p className="text-xs text-muted-foreground">
                Ready to reach out? Let's look at the messaging experience next.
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

