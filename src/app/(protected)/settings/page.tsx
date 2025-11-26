"use client";

import { useState, useEffect, useCallback } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor, CreditCard, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { useToast } from "@/hooks/use-toast";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  const [subscription, setSubscription] = useState<any>(null);
  const [emailUsage, setEmailUsage] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [openingPortal, setOpeningPortal] = useState(false);

  const fetchSubscription = useCallback(async () => {
    if (!user) return;
    try {
      const response = await fetch(`/api/stripe/subscription?userId=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        setSubscription(data.subscription);
        setEmailUsage(data.emailUsage);
      }
    } catch (error) {
      console.error("Failed to fetch subscription:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  const handleManageBilling = async () => {
    if (!user) return;
    setOpeningPortal(true);
    try {
      const response = await fetch("/api/stripe/create-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid }),
      });

      if (!response.ok) {
        throw new Error("Failed to create portal session");
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      }
    } catch (error) {
      toast({
        title: "Failed to open billing portal",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setOpeningPortal(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Settings"
          description="Manage your application preferences and settings."
        />
        
        <div className="max-w-2xl space-y-6">
          {/* Subscription Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Subscription & Billing
              </CardTitle>
              <CardDescription>
                Manage your subscription plan and billing information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center py-2">
                      <span className="text-sm text-muted-foreground">Current Plan</span>
                      <span className="text-sm font-medium capitalize">{subscription?.plan || "Free"}</span>
                    </div>
                    {emailUsage && (
                      <div className="flex justify-between items-center py-2">
                        <span className="text-sm text-muted-foreground">Email Usage</span>
                        <span className="text-sm font-medium">
                          {emailUsage.remaining === -1 ? (
                            <span className="text-primary">Unlimited</span>
                          ) : (
                            `${emailUsage.used}/${emailUsage.limit} emails`
                          )}
                        </span>
                      </div>
                    )}
                    {subscription?.currentPeriodEnd && (
                      <div className="flex justify-between items-center py-2">
                        <span className="text-sm text-muted-foreground">
                          {subscription.plan === "FREE" ? "Next reset" : "Renews on"}
                        </span>
                        <span className="text-sm font-medium">
                          {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => router.push("/pricing")}
                    >
                      Change Plan
                    </Button>
                    {subscription?.plan !== "FREE" && (
                      <Button
                        variant="outline"
                        onClick={handleManageBilling}
                        disabled={openingPortal}
                      >
                        {openingPortal ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Opening...
                          </>
                        ) : (
                          "Manage Billing"
                        )}
                      </Button>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Appearance Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Customize how Icebreaker looks on your device.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-3 block">Theme</label>
                <div className="flex gap-3">
                  <Button
                    variant={theme === "light" ? "default" : "outline"}
                    onClick={() => setTheme("light")}
                    className="flex-1 flex items-center gap-2"
                  >
                    <Sun className="h-4 w-4" />
                    Light
                  </Button>
                  <Button
                    variant={theme === "dark" ? "default" : "outline"}
                    onClick={() => setTheme("dark")}
                    className="flex-1 flex items-center gap-2"
                  >
                    <Moon className="h-4 w-4" />
                    Dark
                  </Button>
                  <Button
                    variant={theme === "system" ? "default" : "outline"}
                    onClick={() => setTheme("system")}
                    className="flex-1 flex items-center gap-2"
                  >
                    <Monitor className="h-4 w-4" />
                    System
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Choose how Icebreaker looks, or sync with your system settings.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* About Settings */}
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
              <CardDescription>
                Application information and version.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-muted-foreground">Version</span>
                <span className="text-sm font-medium">1.0.0</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-muted-foreground">Built with</span>
                <span className="text-sm font-medium">Next.js, Firebase, Claude AI</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
