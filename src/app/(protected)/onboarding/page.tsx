"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProfileForm } from "@/components/profile/profile-form";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { useTutorial } from "@/hooks/use-tutorial";
import { TutorialOverlay } from "@/components/tutorial/tutorial-overlay";

export default function OnboardingPage() {
  const { user } = useFirebaseUser();
  const router = useRouter();
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);
  const { step, goToStep, completeStep, skipTutorial } = useTutorial(user?.uid);
  const [profileOverlayDismissed, setProfileOverlayDismissed] = useState(false);
  const showProfileOverlay = step === "profile" && !profileOverlayDismissed;
  const profileExistsInitially = useRef<boolean | null>(null);

  useEffect(() => {
    let redirectTimeout: ReturnType<typeof setTimeout> | undefined;

    const checkProfile = async () => {
      if (!user) return;

      try {
        const response = await fetch(`/api/profile?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          if (data.profile && data.profile.name) {
            if (profileExistsInitially.current === null) {
              profileExistsInitially.current = true;
            }
            setHasProfile(true);
            if (step === "profile") {
              completeStep("profile");
            }
            if (profileExistsInitially.current) {
              redirectTimeout = setTimeout(() => router.push("/discover"), 1000);
            }
          } else if (profileExistsInitially.current === null) {
            profileExistsInitially.current = false;
          }
        }
      } catch (error) {
        console.error("Error checking profile:", error);
      } finally {
        setCheckingProfile(false);
      }
    };

    checkProfile();

    return () => {
      if (redirectTimeout) {
        clearTimeout(redirectTimeout);
      }
    };
  }, [user, router, step, completeStep]);

  useEffect(() => {
    if (user && step === "welcome") {
      goToStep("profile");
    }
  }, [user, step, goToStep]);

  useEffect(() => {
    if (step !== "profile") {
      setProfileOverlayDismissed(true);
    }
  }, [step]);

  if (checkingProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-muted/20">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (hasProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-muted/20">
        <Card className="max-w-md">
          <CardContent className="py-12 text-center">
            <p className="text-lg font-medium mb-4">Profile found! Taking you to Discover…</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="border-b border-border bg-card/95 backdrop-blur-lg">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">Welcome to IceBreaker!</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 py-8">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create Your Profile</CardTitle>
            <CardDescription>
              Let's set up your profile so you can connect with other researchers, share your work, and collaborate!
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-sm mb-2 text-blue-900 dark:text-blue-100">What you'll be able to do:</h3>
              <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-200">
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span>
                  <span>Browse and connect with researchers</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span>
                  <span>Share your research posts and updates</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span>
                  <span>Message other researchers</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span>
                  <span>Like and comment on posts</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-blue-600">✓</span>
                  <span>Use AI-powered outreach tools</span>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <ProfileForm
          onComplete={() => {
            completeStep("profile");
            router.push("/discover");
          }}
        />
      </main>

      {showProfileOverlay ? (
        <TutorialOverlay
          stepLabel="Step 2 of 5"
          title="Create your profile"
          description={
            <div className="space-y-3">
              <p>
                Fill out your profile so others know who you are. Add your school, interests, and an optional photo. This helps IceBreaker personalize recommendations.
              </p>
              <p className="text-xs text-muted-foreground">
                Once you save, we’ll show you how to discover people, message them, and explore posts.
              </p>
            </div>
          }
          primaryLabel="Start"
          onPrimary={() => {
            setProfileOverlayDismissed(true);
          }}
          secondaryLabel="Skip tutorial"
          onSecondary={() => {
            setProfileOverlayDismissed(true);
            skipTutorial();
          }}
        />
      ) : null}
    </div>
  );
}

