"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { DraftCard } from "@/components/drafts/draft-card";
import { Button } from "@/components/ui/button";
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
    const fetchRuns = async () => {
      if (!user) return;
      
      setLoading(true);
      try {
        const response = await fetch(`/api/templates?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          setRuns(data.templates || []);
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

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-muted-foreground">Loading drafts...</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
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
              <div className="flex items-center gap-2 text-sm text-green-600 font-medium">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Gmail Connected
              </div>
            ) : null
          }
        />

        {!gmailConnected && runs.length > 0 && (
          <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-yellow-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div>
                <h3 className="font-medium text-yellow-900">Gmail Not Connected</h3>
                <p className="text-sm text-yellow-700 mt-1">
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
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-muted-foreground mb-4">No drafts yet</p>
            <Button asChild>
              <Link href="/new">Create your first run</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {runs.map((run) => (
              <div key={run.id} className="relative">
                <DraftCard
                  id={run.id}
                  subject={run.subject || "No subject"}
                  recipient={run.professorName || "Unknown"}
                  status={run.status}
                  updatedAt={new Date(run.timestamp).toLocaleDateString()}
                  onApprove={handleApprove}
                  onSend={handleSend}
                />
                {!run.professorEmail && run.status === "approved" && (
                  <div className="absolute top-2 right-2">
                    <div className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full font-medium">
                      No email
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
