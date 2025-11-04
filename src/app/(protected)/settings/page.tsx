"use client";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { ProfileForm } from "@/components/profile/profile-form";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Manage your profile and account settings."
        />
        
        <div className="max-w-2xl">
          <ProfileForm />
        </div>
      </div>
    </AppShell>
  );
}
