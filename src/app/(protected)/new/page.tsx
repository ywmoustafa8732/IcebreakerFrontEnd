"use client";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { NewRunForm } from "@/components/dashboard/new-run-form";

export default function NewRunPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="New Run"
          description="Upload candidate résumés, configure outreach templates, and stage drafts for approval."
        />
        <NewRunForm />
      </div>
    </AppShell>
  );
}
