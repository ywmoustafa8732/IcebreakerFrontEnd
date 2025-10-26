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
          title: "Sent!",
          description: "Email has been sent successfully"
        });
      } else {
        const errorData = await response.json();
        
        // Check if Gmail needs to be connected
        if (errorData.needsAuth) {
          toast({
            title: "Gmail Not Connected",
            description: "Please connect your Gmail account to send emails",
            variant: "destructive"
          });
          // Trigger Gmail connection
          handleConnectGmail();
          return;
        }
        
        throw new Error(errorData.error || "Failed to send");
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
            <Button onClick={handleConnectGmail} disabled={connectingGmail} variant="outline">
              {connectingGmail ? "Connecting..." : "Connect Gmail"}
            </Button>
          }
        />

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
              <DraftCard
                key={run.id}
                id={run.id}
                subject={run.subject || "No subject"}
                recipient={run.professorName || "Unknown"}
                status={run.status}
                updatedAt={new Date(run.timestamp).toLocaleDateString()}
                onApprove={handleApprove}
                onSend={handleSend}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
