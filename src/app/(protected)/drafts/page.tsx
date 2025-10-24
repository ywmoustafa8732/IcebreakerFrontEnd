"use client";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { DraftCard } from "@/components/drafts/draft-card";

const drafts = [
  {
    id: "1",
    subject: "Follow-up on AI Ethics Collaboration",
    recipient: "Dr. Taylor Owens",
    status: "pending" as const,
    updatedAt: "Oct 22, 2025"
  },
  {
    id: "2",
    subject: "Invitation to speak at Data Science Symposium",
    recipient: "Prof. Maya Chen",
    status: "approved" as const,
    updatedAt: "Oct 21, 2025"
  }
];

export default function DraftsPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Drafts"
          description="Review AI-generated drafts, capture feedback, and request approvals before sending."
        />

        <div className="grid gap-4 md:grid-cols-2">
          {drafts.map((draft) => (
            <DraftCard
              key={draft.id}
              id={draft.id}
              subject={draft.subject}
              recipient={draft.recipient}
              status={draft.status}
              updatedAt={draft.updatedAt}
            />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
