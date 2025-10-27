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
      router.replace("/new");
    }
  }, [user, authLoading, router]);

  // Show loading while checking auth state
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

      router.replace("/new");
    } catch (err) {
      console.error("Sign-in failed", err);
      setError("We couldn’t sign you in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black px-6 relative overflow-hidden">
      {/* Animated gradient orbs */}
      <div className="absolute top-10 left-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-10 right-20 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
      
      <div className="mx-auto w-full max-w-md space-y-8 rounded-lg border border-primary/30 bg-card/50 backdrop-blur-sm p-8 shadow-xl glow-blue relative z-10">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Sign in to IceBreaker
          </h1>
          <p className="text-sm text-gray-400">
            Authenticate with your institutional Google account to access academic outreach tools.
          </p>
        </div>

        <Button 
          className="w-full gradient-blue-purple hover:opacity-90 text-white border-0 glow-blue" 
          size="lg" 
          disabled={loading} 
          onClick={handleGoogleSignIn}
        >
          {loading ? "Signing in…" : "Continue with Google"}
        </Button>

        {error ? <p className="text-sm text-red-400">{error}</p> : null}

        <p className="text-center text-xs text-gray-500">
          By signing in, you agree to maintain outreach compliance and obtain approvals before sending emails.
        </p>
      </div>
    </div>
  );
}
