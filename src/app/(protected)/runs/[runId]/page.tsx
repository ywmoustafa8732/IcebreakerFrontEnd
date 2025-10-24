"use client";

import { notFound } from "next/navigation";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { DraftCard } from "@/components/drafts/draft-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const runs = new Map([
  [
    "run-1",
    {
      id: "run-1",
      name: "AI Fellowship Outreach",
      institution: "Stanford University",
      summary: "Targeting AI PhD candidates for 2025 fellowships.",
      drafts: [
        {
          id: "draft-1",
          subject: "Invitation to collaborate on AI Safety",
          recipient: "Dr. Taylor Owens",
          status: "pending" as const,
          updatedAt: "Oct 22, 2025"
        }
      ]
    }
  ]
]);

type RunDetailsPageProps = {
  params: { runId: string };
};

export default function RunDetailsPage({ params }: RunDetailsPageProps) {
  const run = runs.get(params.runId);

  if (!run) {
    notFound();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title={run.name}
          description={`${run.institution} · ${run.summary}`}
        />

        <Card>
          <CardHeader>
            <CardTitle>Approval queue</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {run.drafts.map((draft) => (
              <DraftCard
                key={draft.id}
                id={draft.id}
                subject={draft.subject}
                recipient={draft.recipient}
                status={draft.status}
                updatedAt={draft.updatedAt}
              />
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
