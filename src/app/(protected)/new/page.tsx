"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { useRouter } from "next/navigation";

import { AppShell } from "@/components/core/app-shell";
import { OnboardingWalkthrough } from "@/components/onboarding/onboarding-walkthrough";
import { PageHeader } from "@/components/core/page-header";
import { NewRunForm } from "@/components/dashboard/new-run-form";
import { Button } from "@/components/ui/button";
import { OutreachTutorial } from "@/components/onboarding/outreach-tutorial";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

export default function NewRunPage() {
  const { user, loading } = useFirebaseUser();
  const router = useRouter();
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [hasSeenTutorial, setHasSeenTutorial] = useState<boolean>(true);
  const hasInitialized = useRef(false);

  const storageKey = useMemo(() => (user ? `outreach-tutorial-${user.uid}` : null), [user]);

  useEffect(() => {
    if (loading || !storageKey) {
      return;
    }
    if (typeof window === "undefined") {
      return;
    }

    const hasSeen = localStorage.getItem(storageKey);
    setHasSeenTutorial(Boolean(hasSeen));
    if (!hasSeen) {
      const timer = setTimeout(() => setTutorialOpen(true), 200);
      return () => clearTimeout(timer);
    } else {
      hasInitialized.current = true;
    }
  }, [loading, storageKey]);

  const markTutorialSeen = () => {
    if (!storageKey || typeof window === "undefined") {
      return;
    }
    localStorage.setItem(storageKey, "seen");
    setHasSeenTutorial(true);
    hasInitialized.current = true;
  };

  const handleCloseTutorial = () => {
    const firstTime = !hasSeenTutorial && !hasInitialized.current;
    markTutorialSeen();
    setTutorialOpen(false);
    if (firstTime) {
      router.push("/drafts?connectPrompt=1");
    }
  };

  const handleViewDrafts = () => {
    markTutorialSeen();
    setTutorialOpen(false);
    router.push("/drafts");
  };

  return (
    <AppShell>
      <OutreachTutorial
        open={tutorialOpen}
        onOpenChange={(value) => {
          if (!value) {
            markTutorialSeen();
          }
          setTutorialOpen(value);
        }}
        onDismiss={handleCloseTutorial}
        onViewDrafts={handleViewDrafts}
      />
      <OnboardingWalkthrough />
      <div className="space-y-6">
        <PageHeader
          title="New Run"
          description="Upload candidate resumes, configure outreach templates, and stage drafts for approval."
          actions={
            <Button variant="outline" size="sm" onClick={() => setTutorialOpen(true)}>
              Outreach walkthrough
            </Button>
          }
        />
        <NewRunForm />
      </div>
    </AppShell>
  );
}
