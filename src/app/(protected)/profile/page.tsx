"use client";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { ProfileForm } from "@/components/profile/profile-form";

export default function ProfilePage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Profile"
          description="Manage your profile and public information."
        />
        
        <div className="max-w-2xl">
          <ProfileForm />
        </div>
      </div>
    </AppShell>
  );
}
