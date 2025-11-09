"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ProfileForm } from "@/components/profile/profile-form";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { useTutorial } from "@/hooks/use-tutorial";
import { TutorialOverlay } from "@/components/tutorial/tutorial-overlay";
import { useToast } from "@/hooks/use-toast";

export default function OnboardingPage() {
  const { user } = useFirebaseUser();
  const router = useRouter();
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);
  const [deletedProfileInfo, setDeletedProfileInfo] = useState<{ recoverUntil?: string | null } | null>(null);
  const [recovering, setRecovering] = useState(false);
  const { step, goToStep, completeStep, skipTutorial } = useTutorial(user?.uid);
  const [profileOverlayDismissed, setProfileOverlayDismissed] = useState(false);
  const showProfileOverlay = step === "profile" && !profileOverlayDismissed;
  const profileExistsInitially = useRef<boolean | null>(null);
  const redirectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { toast } = useToast();

  const fetchProfileStatus = useCallback(async () => {
    if (!user) return;

    setCheckingProfile(true);
    setDeletedProfileInfo(null);

    try {
      const response = await fetch(`/api/profile?userId=${user.uid}&includeDeleted=true`);
      if (response.ok) {
        const data = await response.json();
        if (data.profile && data.profile.name) {
          if (profileExistsInitially.current === null) {
            profileExistsInitially.current = true;
          }
          setHasProfile(true);
          setDeletedProfileInfo(null);
          if (step === "profile") {
            completeStep("profile");
          }
          if (profileExistsInitially.current) {
            if (redirectTimeoutRef.current) {
              clearTimeout(redirectTimeoutRef.current);
            }
            redirectTimeoutRef.current = setTimeout(() => router.push("/discover"), 1000);
          }
        } else {
          setHasProfile(false);
          if (profileExistsInitially.current === null) {
            profileExistsInitially.current = false;
          }
          if (redirectTimeoutRef.current) {
            clearTimeout(redirectTimeoutRef.current);
            redirectTimeoutRef.current = null;
          }
        }
      } else if (response.status === 410) {
        const data = await response.json().catch(() => ({}));
        setHasProfile(false);
        setDeletedProfileInfo({
          recoverUntil: data?.recoverUntil ?? null
        });
        if (profileExistsInitially.current === null) {
          profileExistsInitially.current = true;
        }
        if (redirectTimeoutRef.current) {
          clearTimeout(redirectTimeoutRef.current);
          redirectTimeoutRef.current = null;
        }
      } else if (response.status === 404) {
        setHasProfile(false);
        if (profileExistsInitially.current === null) {
          profileExistsInitially.current = false;
        }
        if (redirectTimeoutRef.current) {
          clearTimeout(redirectTimeoutRef.current);
          redirectTimeoutRef.current = null;
        }
      } else {
        console.error("Unexpected profile check response:", response.status, await response.text());
      }
    } catch (error) {
      console.error("Error checking profile:", error);
    } finally {
      setCheckingProfile(false);
    }
  }, [user, step, completeStep, router]);

  useEffect(() => {
    if (!user) return;
    fetchProfileStatus();
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current);
      }
    };
  }, [user, fetchProfileStatus]);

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

  const recoverDeadline = deletedProfileInfo?.recoverUntil
    ? new Date(deletedProfileInfo.recoverUntil)
    : null;
  const isRecoveryActive = recoverDeadline ? recoverDeadline.getTime() > Date.now() : false;
  const formattedDeadline = recoverDeadline ? recoverDeadline.toLocaleString() : null;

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
        {deletedProfileInfo ? (
          <Card className="mb-6 border-destructive/40 bg-destructive/5">
            <CardHeader>
              <CardTitle className="text-destructive">Recover your profile</CardTitle>
              <CardDescription>
                We found a profile that was deleted. You can restore it within 30 days of deletion.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {formattedDeadline && (
                <p className="text-sm text-muted-foreground">
                  Recovery window ends on <span className="font-medium text-foreground">{formattedDeadline}</span>.
                </p>
              )}
              {!isRecoveryActive ? (
                <p className="text-sm text-muted-foreground">
                  The recovery window has expired. You can create a new profile below.
                </p>
              ) : (
                <Button
                  onClick={async () => {
                    if (!user) return;
                    setRecovering(true);
                    try {
                      const response = await fetch("/api/profile/recover", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ userId: user.uid, requesterId: user.uid })
                      });
                      if (response.ok) {
                        toast({
                          title: "Profile recovered",
                          description: "Welcome back! We've restored your profile and posts."
                        });
                        setDeletedProfileInfo(null);
                        await fetchProfileStatus();
                      } else if (response.status === 410) {
                        toast({
                          title: "Recovery expired",
                          description: "The recovery window has closed. Please create a new profile.",
                          variant: "destructive"
                        });
                        setDeletedProfileInfo((info) => (info ? { ...info, recoverUntil: null } : info));
                      } else {
                        const errorData = await response.json().catch(() => ({}));
                        toast({
                          title: "Failed to recover",
                          description: errorData.error || "Please try again later.",
                          variant: "destructive"
                        });
                      }
                    } catch (error) {
                      console.error("Failed to recover profile:", error);
                      toast({
                        title: "Failed to recover",
                        description: "Something went wrong. Please try again.",
                        variant: "destructive"
                      });
                    } finally {
                      setRecovering(false);
                    }
                  }}
                  disabled={recovering}
                >
                  {recovering ? "Restoring..." : "Restore profile"}
                </Button>
              )}
            </CardContent>
          </Card>
        ) : null}

        {(!deletedProfileInfo || !isRecoveryActive) && (
          <>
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
              disabled={Boolean(deletedProfileInfo && isRecoveryActive)}
              onComplete={() => {
                completeStep("profile");
                router.push("/discover");
              }}
            />
          </>
        )}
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

