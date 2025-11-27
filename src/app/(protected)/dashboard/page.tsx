"use client";

import { signOut as firebaseSignOut } from "firebase/auth";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Settings, LogOut, Rocket, Mail } from "lucide-react";

import { AppShell } from "@/components/core/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { getFirebaseAuth } from "@/lib/firebase-client";

export default function DashboardPage() {
  const { user } = useFirebaseUser();
  const router = useRouter();
  const [stats, setStats] = useState({
    totalRuns: 0,
    draftRuns: 0,
    sentRuns: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;

      try {
        const runsRes = await fetch(`/api/templates?userId=${user.uid}`);
        const runsData = await runsRes.json();
        const runs = runsData.templates?.filter((t: any) => t.subject && t.body) || [];

        setStats({
          totalRuns: runs.length,
          draftRuns: runs.filter((r: any) => r.status === "draft").length,
          sentRuns: runs.filter((r: any) => r.status === "sent").length
        });
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
      }
    };

    fetchStats();
  }, [user]);

  const handleSignOut = async () => {
    try {
      const auth = getFirebaseAuth();
      await firebaseSignOut(auth);
      router.push("/");
      setTimeout(() => {
        window.location.href = "/";
      }, 100);
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  return (
    <AppShell>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Welcome Header */}
        <div className="text-center space-y-4 pt-8">
          <h1 className="text-4xl font-bold tracking-tight">
            Academic Outreach Tool
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            AI-powered email campaigns for reaching professors and research opportunities
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">Total Campaigns</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.totalRuns}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">Drafts</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.draftRuns}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">{stats.sentRuns}</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          <Card className="border-2 hover:border-primary/50 hover:shadow-lg transition-all cursor-pointer group">
            <Link href="/new">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-full bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                    <Rocket className="h-6 w-6 text-purple-600" />
                  </div>
                  <CardTitle className="text-xl">Create New Campaign</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Start a new outreach run with AI-generated emails
                </CardDescription>
              </CardContent>
            </Link>
          </Card>

          <Card className="border-2 hover:border-primary/50 hover:shadow-lg transition-all cursor-pointer group">
            <Link href="/drafts">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
                    <Mail className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">View Drafts</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  Review, edit, and send your email campaigns
                </CardDescription>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Additional Actions */}
        <div className="flex justify-center gap-4 pb-8">
          <Button variant="outline" asChild>
            <Link href="/">
              Back to Home
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/settings">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Link>
          </Button>
          <Button variant="ghost" onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>

        {/* Getting Started Guide */}
        {stats.totalRuns === 0 && (
          <Card className="max-w-2xl mx-auto border-purple-500/50 bg-purple-500/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Rocket className="h-5 w-5 text-purple-600" />
                Get Started with Your First Campaign
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <CardDescription>
                Ready to reach out to professors and research labs? Follow these steps:
              </CardDescription>
              <ol className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <span className="font-semibold text-purple-600">1.</span>
                  <span>Upload your resume or CV</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-purple-600">2.</span>
                  <span>Search for professors in your field</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-purple-600">3.</span>
                  <span>Let AI generate personalized emails</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-purple-600">4.</span>
                  <span>Review, approve, and send via Gmail</span>
                </li>
              </ol>
              <Button asChild className="w-full">
                <Link href="/new">
                  <Rocket className="mr-2 h-4 w-4" />
                  Create First Campaign
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
