import { AppShell } from "@/components/core/app-shell";
import { OnboardingWalkthrough } from "@/components/onboarding/onboarding-walkthrough";
import { PageHeader } from "@/components/core/page-header";
import { AccountSettingsForm } from "@/components/settings/account-settings-form";
import { NotificationPreferences } from "@/components/settings/notification-preferences";
import { ThemeSettings } from "@/components/settings/theme-settings";

export default function SettingsPage() {
  return (
    <AppShell>
      <OnboardingWalkthrough />
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Manage your IceBreaker profile, notification preferences, and compliance defaults."
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <AccountSettingsForm />
          <NotificationPreferences />
        </div>

        <ThemeSettings />
      </div>
    </AppShell>
  );
}
