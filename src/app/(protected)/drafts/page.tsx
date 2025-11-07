"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderOpen, ChevronDown, ChevronRight } from "lucide-react";

import { AppShell } from "@/components/core/app-shell";
import { OnboardingWalkthrough } from "@/components/onboarding/onboarding-walkthrough";
import { PageHeader } from "@/components/core/page-header";
// DraftCard import removed - using Card component directly instead
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

type Run = {
  id: string;
  runName: string;
  subject: string;
  professorName: string;
  professorEmail?: string;
  status: "draft" | "approved" | "sent";
  timestamp: string;
  campaign?: string;
};

export default function DraftsPage() {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [checkingGmail, setCheckingGmail] = useState(true);
  const [expandedCampaigns, setExpandedCampaigns] = useState<Set<string>>(new Set(["Uncategorized"]));

  // Check if Gmail is already connected
  useEffect(() => {
    const checkGmailConnection = async () => {
      if (!user) return;
      
      setCheckingGmail(true);
      try {
        const response = await fetch(`/api/auth/gmail/status?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          setGmailConnected(data.connected);
        }
      } catch (error) {
        console.error("Error checking Gmail connection:", error);
      } finally {
        setCheckingGmail(false);
      }
    };

    checkGmailConnection();
  }, [user]);

  // Check for success message from OAuth redirect
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const success = urlParams.get("success");
    const error = urlParams.get("error");

    if (success) {
      setGmailConnected(true);
      toast({
        title: "Success!",
        description: success
      });
      // Clean URL
      window.history.replaceState({}, "", "/drafts");
    } else if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive"
      });
      // Clean URL
      window.history.replaceState({}, "", "/drafts");
    }
  }, [toast]);

  useEffect(() => {
    if (checkingGmail) return;
    const urlParams = new URLSearchParams(window.location.search);
    const connectPrompt = urlParams.get("connectPrompt");
    if (connectPrompt === "1") {
      if (!gmailConnected) {
        toast({
          title: "Connect Gmail",
          description: "Link your Gmail account so you can send approved outreach emails directly from IceBreaker.",
        });
      }
      window.history.replaceState({}, "", "/drafts");
    }
  }, [checkingGmail, gmailConnected, toast]);

  useEffect(() => {
    const fetchRuns = async () => {
      if (!user) return;
      
      setLoading(true);
      try {
        const response = await fetch(`/api/templates?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          // Normalize status: convert "pending" to "draft" for backwards compatibility
          // Filter out runs that have no email content (skipped runs or empty emails)
          const normalizedRuns = (data.templates || [])
            .filter((run: any) => {
              // Keep only runs that have actual email content
              return run.status !== "skipped_no_email" && 
                     run.subject && 
                     run.body;
            })
            .map((run: any) => ({
              ...run,
              status: (run.status === "pending" ? "draft" : run.status) as "draft" | "approved" | "sent"
            })) as Run[];
          setRuns(normalizedRuns);
        } else {
          throw new Error("Failed to fetch runs");
        }
      } catch (error) {
        console.error("Error fetching runs:", error);
        toast({
          title: "Error",
          description: "Failed to load drafts",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchRuns();
  }, [user, toast]);

  const handleApprove = async (runId: string) => {
    if (!user) return;
    
    setApproving(runId);
    try {
      const response = await fetch(`/api/runs/${runId}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (response.ok) {
        // Update local state
        setRuns(runs.map(run => 
          run.id === runId ? { ...run, status: "approved" as const } : run
        ));
        toast({
          title: "Approved!",
          description: "Email is ready to send"
        });
      } else {
        throw new Error("Failed to approve");
      }
    } catch (error) {
      console.error("Error approving run:", error);
      toast({
        title: "Error",
        description: "Failed to approve email",
        variant: "destructive"
      });
    } finally {
      setApproving(null);
    }
  };

  const handleSend = async (runId: string) => {
    if (!user) return;
    
    // Check if Gmail is connected before attempting to send
    if (!gmailConnected) {
      toast({
        title: "Gmail Not Connected",
        description: "Please connect your Gmail account first",
        variant: "destructive"
      });
      return;
    }
    
    setSending(runId);
    try {
      const response = await fetch(`/api/runs/${runId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (response.ok) {
        // Update local state
        setRuns(runs.map(run => 
          run.id === runId ? { ...run, status: "sent" as const } : run
        ));
        toast({
          title: "Sent! ✉️",
          description: "Email has been sent successfully"
        });
      } else {
        const errorData = await response.json();
        
        // Check if Gmail needs to be reconnected
        if (errorData.needsAuth) {
          setGmailConnected(false);
          toast({
            title: "Gmail Authentication Expired",
            description: "Please reconnect your Gmail account",
            variant: "destructive"
          });
          return;
        }
        
        throw new Error(errorData.details || errorData.error || "Failed to send");
      }
    } catch (error) {
      console.error("Error sending email:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send email",
        variant: "destructive"
      });
    } finally {
      setSending(null);
    }
  };

  const handleConnectGmail = async () => {
    if (!user) return;
    
    setConnectingGmail(true);
    try {
      const response = await fetch(`/api/auth/gmail?userId=${user.uid}`);
      const data = await response.json();
      
      if (data.authUrl) {
        // Redirect to Google OAuth
        window.location.href = data.authUrl;
      } else {
        throw new Error("Failed to get auth URL");
      }
    } catch (error) {
      console.error("Error connecting Gmail:", error);
      toast({
        title: "Error",
        description: "Failed to connect Gmail",
        variant: "destructive"
      });
      setConnectingGmail(false);
    }
  };

  const toggleCampaign = (campaign: string) => {
    setExpandedCampaigns(prev => {
      const next = new Set(prev);
      if (next.has(campaign)) {
        next.delete(campaign);
      } else {
        next.add(campaign);
      }
      return next;
    });
  };

  // Group runs by campaign
  const campaignGroups = runs.reduce((acc, run) => {
    const campaign = run.campaign || "Uncategorized";
    if (!acc[campaign]) {
      acc[campaign] = [];
    }
    acc[campaign].push(run);
    return acc;
  }, {} as Record<string, Run[]>);

  const campaigns = Object.keys(campaignGroups).sort((a, b) => {
    if (a === "Uncategorized") return 1;
    if (b === "Uncategorized") return -1;
    return a.localeCompare(b);
  });

  if (loading) {
    return (
      <AppShell>
        <OnboardingWalkthrough />
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-muted-foreground">Loading drafts...</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <OnboardingWalkthrough />
      <div className="space-y-6">
        <PageHeader
          title="Drafts"
          description="Review AI-generated drafts, approve them, and send emails to professors."
          actions={
            !checkingGmail && !gmailConnected ? (
              <Button onClick={handleConnectGmail} disabled={connectingGmail} variant="outline">
                {connectingGmail ? "Connecting..." : "Connect Gmail"}
              </Button>
            ) : gmailConnected ? (
              <div className="flex items-center gap-2 text-sm text-primary font-medium">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Gmail Connected
              </div>
            ) : null
          }
        />

        {!gmailConnected && runs.length > 0 && (
          <div className="rounded-lg border border-muted bg-muted/30 p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-muted-foreground mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div>
                <h3 className="font-medium text-foreground">Gmail Not Connected</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Connect your Gmail account to approve and send emails
                </p>
                <Button onClick={handleConnectGmail} disabled={connectingGmail} size="sm" className="mt-3">
                  {connectingGmail ? "Connecting..." : "Connect Gmail Now"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {runs.length === 0 ? (
          <Card className="border-border bg-card backdrop-blur-sm">
            <CardContent className="py-16 text-center">
              <svg className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
                <h3 className="text-lg font-semibold text-foreground mb-2">No Drafts Yet</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  You haven't created any email drafts yet. Start by creating a new run!
                </p>
                <Button asChild>
                  <Link href="/new">Create Your First Draft</Link>
                </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {/* Group by Campaign */}
            {campaigns.map((campaign) => {
              const isExpanded = expandedCampaigns.has(campaign);
              const campaignRuns = campaignGroups[campaign];
              
              return (
                <div key={campaign} className="space-y-3">
                  {/* Campaign Header */}
                  <button
                    onClick={() => toggleCampaign(campaign)}
                    className="w-full flex items-center gap-3 p-4 bg-muted/50 hover:bg-muted rounded-lg transition-colors group"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    )}
                    <FolderOpen className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-lg">{campaign}</span>
                    <span className="ml-auto text-sm text-muted-foreground">
                      {campaignRuns.length} {campaignRuns.length === 1 ? "draft" : "drafts"}
                    </span>
                  </button>

                  {/* Campaign Runs */}
                  {isExpanded && (
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 pl-8">
                      {campaignRuns.map((run) => (
                      <Card
                        key={run.id}
                        className="border-border bg-card backdrop-blur-sm hover:border-primary/30 transition-all relative"
                      >
                        <CardHeader>
                          <CardTitle className="flex items-start justify-between gap-2">
                            <span className="line-clamp-2 text-base">{run.subject || "No subject"}</span>
                          </CardTitle>
                          <CardDescription className="line-clamp-1">
                            To: {run.professorName || "Unknown"}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="text-sm space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Updated:</span>
                            <span className="text-foreground">{new Date(run.timestamp).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Status:</span>
                            <span className="text-foreground capitalize">{run.status}</span>
                          </div>
                          {!run.professorEmail && run.status === "approved" && (
                            <div className="flex items-center gap-2 text-muted-foreground text-xs bg-muted/30 px-2 py-1 rounded border border-border">
                              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                              </svg>
                              No email address
                            </div>
                          )}
                        </CardContent>
                        <CardFooter className="flex flex-col gap-2">
                          <div className="flex gap-2 w-full">
                            {run.status === "draft" && (
                              <Button
                                variant="outline"
                                className="flex-1"
                                onClick={() => handleApprove(run.id)}
                                disabled={approving === run.id}
                              >
                                {approving === run.id ? "Approving..." : "✓ Approve"}
                              </Button>
                            )}
                            {run.status === "approved" && (
                              <Button
                                className="flex-1"
                                onClick={() => handleSend(run.id)}
                                disabled={sending === run.id || !run.professorEmail}
                              >
                                {sending === run.id ? "Sending..." : "📧 Send Email"}
                              </Button>
                            )}
                          </div>
                          <Button asChild variant="ghost" className="w-full text-xs">
                            <Link href={`/runs/${run.id}`}>View Details →</Link>
                          </Button>
                        </CardFooter>
                      </Card>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
