"use client";

import { AppShell } from "@/components/core/app-shell";
import { OnboardingWalkthrough } from "@/components/onboarding/onboarding-walkthrough";
import { PageHeader } from "@/components/core/page-header";
import { NewRunForm } from "@/components/dashboard/new-run-form";

export default function NewRunPage() {
  return (
    <AppShell>
      <OnboardingWalkthrough />
      <div className="space-y-6">
        <PageHeader
          title="New Run"
          description="Upload candidate resumes, configure outreach templates, and stage drafts for approval."
        />
        <NewRunForm />
      </div>
    </AppShell>
  );
}
