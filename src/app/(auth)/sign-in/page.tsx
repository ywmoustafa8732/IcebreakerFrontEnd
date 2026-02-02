"use client";

import { useEffect, useState } from "react";

import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { getFirebaseAuth } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

// ============================================
// TEST USERS - Only these emails can sign in
// Add your test user emails here
// ============================================
const ALLOWED_TEST_USERS = [
  // Original test users
  "y.w.moustafa123@gmail.com",
  "idave0425@gmail.com",
  "havish200730@gmail.com",
  "dailyclipped3@gmail.com",
  // Beta users
  "amardikar@uchicago.edu",
  "jasmeenkm04@gmail.com",
  "aarnavn@stanford.edu",
  "mutahharw@g.ucla.edu",
  "graceannemoores@gmail.com",
  "ayaanarslan.m@gmail.com",
  "Padilemm001@gmail.com",
  "jasonsebastianjr@gmail.com",
  "ziamehta04@gmail.com",
  "joshi.dhruvah@gmail.com",
  "harshikbt@gmail.com",
  "rpool@scu.edu",
  "krishjain@ucsb.edu",
  "osaretinigbinoba32@gmail.com",
  "aryan.senthilk@gmail.com",
  "sebastiancd722@gmail.com",
  "Jpmendoza@scu.edu",
  "mrsmartyofficial7@gmail.com",
  "sajqamar@gmail.com",
  "Steshasimon@berkeley.edu",
  "aryaanushka365@gmail.com",
  "karmuth1@gmail.com",
  "tejusperi@gmail.com",
  "venkatg536@gmail.com",
  "ymoustaf@terpmail.umd.edu",
];

// Set to false to disable test user restriction (allow everyone)
const RESTRICT_TO_TEST_USERS = false;

export default function SignInPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useFirebaseUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user) {
      // Check if user is allowed (if restriction is enabled)
      if (RESTRICT_TO_TEST_USERS && user.email && !ALLOWED_TEST_USERS.map(e => e.toLowerCase()).includes(user.email.toLowerCase())) {
        // User not in allowed list - sign them out
        const auth = getFirebaseAuth();
        signOut(auth);
        setError("Access restricted to approved beta users only.");
        return;
      }
      router.replace("/");
    }
  }, [user, authLoading, router]);

  // Show loading briefly while checking auth state
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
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

      // Check if the signed-in user is in the allowed list (case-insensitive)
      if (RESTRICT_TO_TEST_USERS && credential.user.email && !ALLOWED_TEST_USERS.map(e => e.toLowerCase()).includes(credential.user.email.toLowerCase())) {
        // Sign them out immediately
        await signOut(auth);
        setError(`"${credential.user.email}" is not an approved beta user account.`);
        setLoading(false);
        return;
      }

      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: await credential.user.getIdToken() })
      });

      // Record terms acceptance
      await fetch("/api/auth/accept-terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          userId: credential.user.uid,
          email: credential.user.email,
          acceptedAt: new Date().toISOString()
        })
      });

      router.replace("/");
    } catch (err) {
      console.error("Sign-in failed", err);
      setError("We couldn't sign you in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-primary/5 px-6 relative overflow-hidden">
      {/* Navigation */}
      <nav className="container mx-auto py-6">
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </nav>

      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-100px)]">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
        </div>

        <div className="mx-auto w-full max-w-md space-y-8 relative z-10">
        {/* Logo / Brand */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <span className="text-3xl">🧊</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">
            IceBreaker
          </h1>
          <p className="text-lg text-muted-foreground">
            AI-powered academic outreach
          </p>
        </div>

        {/* Main Card */}
        <div className="rounded-2xl border border-border bg-card/80 backdrop-blur-sm p-8 shadow-2xl space-y-6">
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <h2 className="text-xl font-semibold text-foreground">
                Welcome Back
              </h2>
              <p className="text-sm text-muted-foreground">
                Sign in with your Google account to continue.
              </p>
            </div>

            {/* Terms Acceptance Checkbox */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary focus:ring-offset-0 cursor-pointer"
              />
              <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                I agree to the{" "}
                <a href="/terms" target="_blank" className="text-primary hover:underline">Terms of Service</a>
                {" "}and{" "}
                <a href="/privacy" target="_blank" className="text-primary hover:underline">Privacy Policy</a>
              </span>
            </label>

            <Button 
              className="w-full h-12 text-base" 
              variant="outline"
              disabled={loading || !acceptedTerms} 
              onClick={handleGoogleSignIn}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                  Continue with Google
                </span>
              )}
            </Button>

            {error && (
              <div className="text-sm text-destructive text-center bg-destructive/10 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            {!acceptedTerms && (
              <p className="text-xs text-amber-600 dark:text-amber-400 text-center">
                Please accept the Terms of Service and Privacy Policy to continue.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} IceBreaker. All rights reserved.
        </p>
        </div>
      </div>
    </div>
  );
}
