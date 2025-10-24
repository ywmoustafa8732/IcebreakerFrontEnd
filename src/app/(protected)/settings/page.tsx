import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { AccountSettingsForm } from "@/components/settings/account-settings-form";
import { NotificationPreferences } from "@/components/settings/notification-preferences";

export default function SettingsPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Manage your Ice Breaker profile, notification preferences, and compliance defaults."
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <AccountSettingsForm />
          <NotificationPreferences />
        </div>
      </div>
    </AppShell>
  );
}
