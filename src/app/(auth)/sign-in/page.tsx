"use client";

import { useEffect, useState } from "react";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getFirebaseAuth } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

export default function SignInPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useFirebaseUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/onboarding");
    }
  }, [user, authLoading, router]);

  // Show loading briefly while checking auth state (max 1 second)
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Don't render sign-in form if already authenticated
  if (user) {
    return null; // Will redirect
  }

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const credential = await signInWithPopup(auth, provider);

      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: await credential.user.getIdToken() })
      });

      router.replace("/onboarding");
    } catch (err) {
      console.error("Sign-in failed", err);
      setError("We couldn’t sign you in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 relative overflow-hidden">
      <div className="mx-auto w-full max-w-md space-y-8 rounded-lg border border-border bg-card backdrop-blur-sm p-8 shadow-xl relative z-10">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            Sign in to IceBreaker
          </h1>
          <p className="text-sm text-muted-foreground">
            Authenticate with your institutional Google account to access academic outreach tools.
          </p>
        </div>

        <Button 
          className="w-full" 
          size="lg" 
          disabled={loading} 
          onClick={handleGoogleSignIn}
        >
          {loading ? "Signing in…" : "Continue with Google"}
        </Button>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <p className="text-center text-xs text-muted-foreground">
          By signing in, you agree to maintain outreach compliance and obtain approvals before sending emails.
        </p>
      </div>
    </div>
  );
}
