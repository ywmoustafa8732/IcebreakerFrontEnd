"use client";

import { useQuery } from "@tanstack/react-query";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { CandidateTable } from "@/components/dashboard/candidate-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

type Run = {
  id: string;
  runName: string;
  candidateName: string;
  candidateEmail: string;
  professorName: string;
  professorTitle?: string;
  professorResearch?: string;
  professorEmail?: string;
  status: "draft" | "approved" | "sent";
  createdAt: { seconds: number };
};

export default function DashboardPage() {
  const { user } = useFirebaseUser();
  
  // Fetch all runs for the user
  const { data, isLoading } = useQuery<Run[]>({
    queryKey: ["templates", user?.uid],
    queryFn: async () => {
      if (!user?.uid) return [];
      const response = await fetch(`/api/templates?userId=${user.uid}`);
      if (!response.ok) throw new Error("Failed to fetch runs");
      return response.json();
    },
    enabled: !!user?.uid,
  });

  // Ensure runs is always an array
  const runs = Array.isArray(data) ? data : [];

  // Calculate statistics
  const pendingApprovals = runs.filter(run => run.status === "draft" || run.status === "approved").length;
  const emailsSent = runs.filter(run => run.status === "sent").length;

  // Convert runs to candidates format for the table (show 5 most recent)
  const recentCandidates = runs
    .sort((a, b) => b.createdAt.seconds - a.createdAt.seconds)
    .slice(0, 5)
    .map(run => ({
      id: run.id,
      name: run.professorName || "Unknown Professor",
      email: run.professorEmail || "No email",
      institution: run.professorTitle?.split(",")[1]?.trim() || "Unknown Institution",
      status: run.status === "draft" ? "new" as const : run.status === "sent" ? "contacted" as const : "approved" as const
    }));

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Dashboard"
          description="Monitor active outreach runs, approvals, and upcoming follow-ups."
        />

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Pending Approvals</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : (
                <div>
                  <p className="text-3xl font-bold">{pendingApprovals}</p>
                  <p className="text-sm text-muted-foreground">
                    {pendingApprovals === 1 ? "draft requires" : "drafts require"} review
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Emails Sent</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : (
                <div>
                  <p className="text-3xl font-bold">{emailsSent}</p>
                  <p className="text-sm text-muted-foreground">
                    {emailsSent === 1 ? "email sent" : "emails sent"} successfully
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Candidates</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading recent candidates...</p>
            ) : recentCandidates.length === 0 ? (
              <p className="text-sm text-muted-foreground">No candidates yet. Create your first run!</p>
            ) : (
              <CandidateTable
                candidates={recentCandidates}
                onSelect={(candidate) => {
                  // Navigate to the run details page
                  window.location.href = `/runs/${candidate.id}`;
                }}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
