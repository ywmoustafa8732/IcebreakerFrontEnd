"use client";

import { useState, useEffect, useCallback } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Monitor, CreditCard, Loader2, Mail, MailCheck, MailX } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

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
  const [gmailConnected, setGmailConnected] = useState(false);
  const [checkingGmail, setCheckingGmail] = useState(false);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [disconnectingGmail, setDisconnectingGmail] = useState(false);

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

  const checkGmailStatus = useCallback(async () => {
    if (!user) {
      setGmailConnected(false);
      return;
    }

    try {
      setCheckingGmail(true);
      const response = await fetch(`/api/auth/gmail/status?userId=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        setGmailConnected(!!data.connected);
      }
    } catch (error) {
      console.error("Failed to check Gmail status", error);
    } finally {
      setCheckingGmail(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSubscription();
    checkGmailStatus();
    
    // Check for Gmail connection success/error from OAuth callback
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('gmailSuccess') === '1') {
      checkGmailStatus();
      toast({
        title: "Gmail connected",
        description: "Your Gmail account has been connected successfully.",
      });
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname);
    } else if (urlParams.get('gmailError') === '1') {
      checkGmailStatus();
      toast({
        title: "Gmail connection failed",
        description: "Failed to connect Gmail. Please try again.",
        variant: "destructive",
      });
      // Clean up URL
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [fetchSubscription, checkGmailStatus, toast]);

  const handleConnectGmail = useCallback(async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in before connecting Gmail.",
        variant: "destructive",
      });
      return;
    }

    setConnectingGmail(true);
    try {
      const response = await fetch(`/api/auth/gmail?userId=${user.uid}`);
      const data = await response.json();
      if (data.authUrl) {
        window.location.href = data.authUrl;
      } else {
        throw new Error("Failed to initiate Gmail connection");
      }
    } catch (error) {
      console.error("Failed to connect Gmail", error);
      setConnectingGmail(false);
      toast({
        title: "Gmail connection failed",
        description: "Try again or check your Google account permissions.",
        variant: "destructive",
      });
    }
    // Note: After OAuth redirect, checkGmailStatus will be called automatically
  }, [user, toast]);

  const handleDisconnectGmail = useCallback(async () => {
    if (!user) {
      toast({
        title: "Error",
        description: "You must be signed in to disconnect Gmail.",
        variant: "destructive",
      });
      return;
    }

    setDisconnectingGmail(true);
    try {
      console.log("[settings] Attempting to disconnect Gmail for user:", user.uid);
      const response = await fetch("/api/auth/gmail/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        console.error("[settings] Disconnect failed:", data);
        throw new Error(data.error || "Failed to disconnect Gmail");
      }

      console.log("[settings] Gmail disconnected successfully");
      setGmailConnected(false);
      // Refresh status to ensure UI is updated
      await checkGmailStatus();
      toast({
        title: "Gmail disconnected",
        description: "Your Gmail account has been disconnected successfully.",
      });
    } catch (error) {
      console.error("[settings] Failed to disconnect Gmail:", error);
      toast({
        title: "Disconnect failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setDisconnectingGmail(false);
    }
  }, [user, toast, checkGmailStatus]);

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
                    {emailUsage && emailUsage.used !== undefined && emailUsage.limit !== undefined && (
                      <div className="flex justify-between items-center py-2">
                        <span className="text-sm text-muted-foreground">Email Usage</span>
                        <span className="text-sm font-medium">
                          {emailUsage.remaining === -1 || emailUsage.limit === -1 ? (
                            <span className="text-primary">Unlimited</span>
                          ) : emailUsage.remaining === 0 || emailUsage.used >= emailUsage.limit ? (
                            <span className="text-destructive">
                              Amount reached - <Link href="/pricing" className="underline hover:text-destructive/80">upgrade</Link>
                            </span>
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

          {/* Gmail Integration Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Gmail Integration
              </CardTitle>
              <CardDescription>
                Connect or disconnect your Gmail account to send emails.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {checkingGmail ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-sm text-muted-foreground">Connection Status</span>
                    <span className="text-sm font-medium flex items-center gap-2">
                      {gmailConnected ? (
                        <>
                          <MailCheck className="h-4 w-4 text-green-500" />
                          <span className="text-green-500">Connected</span>
                        </>
                      ) : (
                        <>
                          <MailX className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Not Connected</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex gap-3 pt-4">
                    {gmailConnected ? (
                      <Button
                        variant="outline"
                        onClick={handleDisconnectGmail}
                        disabled={disconnectingGmail}
                      >
                        {disconnectingGmail ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Disconnecting...
                          </>
                        ) : (
                          "Disconnect Gmail"
                        )}
                      </Button>
                    ) : (
                      <Button
                        onClick={handleConnectGmail}
                        disabled={connectingGmail}
                      >
                        {connectingGmail ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            Connecting...
                          </>
                        ) : (
                          "Connect Gmail"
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
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
