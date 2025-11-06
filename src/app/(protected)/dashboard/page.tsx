"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { User, Users, MessageCircle, Settings, LogOut, Rocket, Mail } from "lucide-react";

import { AppShell } from "@/components/core/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

export default function DashboardPage() {
  const { user, signOut } = useFirebaseUser();
  const router = useRouter();
  const [stats, setStats] = useState({
    totalRuns: 0,
    conversations: 0,
    profileComplete: false
  });

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;

      try {
        // Fetch basic stats for the dashboard
        const [runsRes, conversationsRes, profileRes] = await Promise.all([
          fetch(`/api/templates?userId=${user.uid}`),
          fetch(`/api/conversations?userId=${user.uid}`),
          fetch(`/api/profile?userId=${user.uid}`)
        ]);

        const runsData = await runsRes.json();
        const conversationsData = await conversationsRes.json();
        const profileData = await profileRes.json();

        setStats({
          totalRuns: runsData.templates?.filter((t: any) => t.subject && t.body).length || 0,
          conversations: conversationsData.conversations?.length || 0,
          profileComplete: !!(profileData.profile?.name && profileData.profile?.school)
        });
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
      }
    };

    fetchStats();
  }, [user]);

  const handleSignOut = async () => {
    await signOut();
    router.push("/intro");
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Welcome Header */}
        <div className="text-center space-y-4 pt-8">
          <h1 className="text-4xl font-bold tracking-tight">
            Welcome to IceBreaker
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Your hub for networking, discovery, and building meaningful connections
          </p>
        </div>

        {/* Main Action Cards */}
        <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          {/* My Profile Card */}
          <Card className="border-2 hover:border-primary/50 transition-all cursor-pointer group">
            <Link href="/profile">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-2xl">My Profile</CardTitle>
                    {!stats.profileComplete && (
                      <Badge variant="secondary" className="mt-1">Incomplete</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Manage your profile, track your outreach, and build your personal brand
                </CardDescription>
                <div className="mt-4 flex gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    <span>{stats.totalRuns} outreach emails</span>
                  </div>
                </div>
              </CardContent>
            </Link>
          </Card>

          {/* Discover Card */}
          <Card className="border-2 hover:border-primary/50 transition-all cursor-pointer group">
            <Link href="/discover">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-2xl">Discover</CardTitle>
                    {stats.conversations > 0 && (
                      <Badge variant="default" className="mt-1">{stats.conversations} active</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Find people with shared interests, connect, and start conversations
                </CardDescription>
                <div className="mt-4 flex gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4" />
                    <span>{stats.conversations} conversations</span>
                  </div>
                </div>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Secondary Actions */}
        <div className="grid md:grid-cols-4 gap-4 max-w-5xl mx-auto">
          <Card className="hover:border-primary/30 transition-all cursor-pointer">
            <Link href="/messages">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">Messages</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm">
                  View all your conversations
                </CardDescription>
              </CardContent>
            </Link>
          </Card>

          <Card className="hover:border-primary/30 transition-all cursor-pointer">
            <Link href="/new">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Rocket className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">New Run</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm">
                  Start a new outreach campaign
                </CardDescription>
              </CardContent>
            </Link>
          </Card>

          <Card className="hover:border-primary/30 transition-all cursor-pointer">
            <Link href="/drafts">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">Drafts</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm">
                  Review and send your emails
                </CardDescription>
              </CardContent>
            </Link>
          </Card>

          <Card className="hover:border-primary/30 transition-all cursor-pointer">
            <Link href="/settings">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Settings className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">Settings</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm">
                  Customize your experience
                </CardDescription>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="flex justify-center gap-4 pb-8">
          <Button variant="outline" asChild>
            <Link href="/intro">
              <Rocket className="mr-2 h-4 w-4" />
              Go to Landing Page
            </Link>
          </Button>
          <Button variant="ghost" onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>

        {/* Profile Completion Prompt */}
        {!stats.profileComplete && (
          <Card className="max-w-2xl mx-auto border-primary/50 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Complete Your Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <CardDescription>
                Add your information to get discovered by others and start networking
              </CardDescription>
              <Button asChild>
                <Link href="/profile">Complete Now</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
