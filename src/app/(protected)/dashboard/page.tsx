"use client";

import { useMemo } from "react";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { CandidateTable } from "@/components/dashboard/candidate-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function DashboardPage() {
  const mockCandidates = useMemo(
    () => [
      {
        id: "1",
        name: "Dr. Alice Nguyen",
        email: "alice.nguyen@example.edu",
        institution: "Stanford University",
        status: "new" as const
      },
      {
        id: "2",
        name: "Prof. Malik Rivera",
        email: "m.rivera@example.edu",
        institution: "MIT",
        status: "approved" as const
      }
    ],
    []
  );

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
              <p className="text-sm text-muted-foreground">2 drafts require approver review.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Emails Sent</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">18 emails sent this week (within rate limits).</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Candidates</CardTitle>
          </CardHeader>
          <CardContent>
            <CandidateTable
              candidates={mockCandidates}
              onSelect={(candidate) => console.log(candidate)}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
