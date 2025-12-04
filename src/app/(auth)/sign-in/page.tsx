"use client";

import { useEffect, useState } from "react";

import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getFirebaseAuth } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

// ============================================
// TEST USERS - Only these emails can sign in
// Add your test user emails here
// ============================================
const ALLOWED_TEST_USERS = [
  "y.w.moustafa123@gmail.com",
  "idave0425@gmail.com",
  "havish200730@gmail.com",
  "dailyclipped3@gmail.com",
  // Add more test user emails here:
];

// Set to false to disable test user restriction (allow everyone)
const RESTRICT_TO_TEST_USERS = true;

export default function SignInPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useFirebaseUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDevLogin, setShowDevLogin] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);
  const [waitlistLoading, setWaitlistLoading] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user) {
      // Check if user is allowed (if restriction is enabled)
      if (RESTRICT_TO_TEST_USERS && user.email && !ALLOWED_TEST_USERS.includes(user.email)) {
        // User not in allowed list - sign them out
        const auth = getFirebaseAuth();
        signOut(auth);
        setError("Access restricted to approved developers and test users only.");
        setShowDevLogin(true);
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

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail || !waitlistEmail.includes("@")) return;
    
    setWaitlistLoading(true);
    setError(null);
    
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: waitlistEmail })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to join waitlist");
      }

      console.log("[waitlist] ✓ Added to waitlist:", waitlistEmail);
      setWaitlistSubmitted(true);
    } catch (err) {
      console.error("Waitlist signup failed:", err);
      setError("Failed to join waitlist. Please try again.");
    } finally {
      setWaitlistLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const credential = await signInWithPopup(auth, provider);

      // Check if the signed-in user is in the allowed list
      if (RESTRICT_TO_TEST_USERS && credential.user.email && !ALLOWED_TEST_USERS.includes(credential.user.email)) {
        // Sign them out immediately
        await signOut(auth);
        setError(`"${credential.user.email}" is not an approved developer or test user account.`);
        setLoading(false);
        return;
      }

      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: await credential.user.getIdToken() })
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-background via-background to-primary/5 px-6 relative overflow-hidden">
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
          
          {!showDevLogin ? (
            <>
              {/* Waitlist Section */}
              <div className="space-y-4">
                <div className="text-center space-y-2">
                  <h2 className="text-xl font-semibold text-foreground">
                    Join the Waitlist
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Be the first to know when we launch. Get early access to our AI-powered email outreach platform.
                  </p>
                </div>

                {!waitlistSubmitted ? (
                  <form onSubmit={handleWaitlistSubmit} className="space-y-3">
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      value={waitlistEmail}
                      onChange={(e) => setWaitlistEmail(e.target.value)}
                      className="h-12 text-base"
                      required
                    />
                    <Button 
                      type="submit"
                      className="w-full h-12 text-base font-semibold"
                      disabled={waitlistLoading}
                    >
                      {waitlistLoading ? (
                        <span className="flex items-center gap-2">
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Joining...
                        </span>
                      ) : (
                        "Join Waitlist"
                      )}
                    </Button>
                  </form>
                ) : (
                  <div className="text-center py-6 space-y-2">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-500/10 text-green-500 mb-2">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h3 className="font-semibold text-foreground">You're on the list!</h3>
                    <p className="text-sm text-muted-foreground">
                      We'll notify you at <span className="font-medium text-foreground">{waitlistEmail}</span> when we launch.
                    </p>
                  </div>
                )}
              </div>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">or</span>
                </div>
              </div>

              {/* Developer Login Link */}
              <div className="text-center">
                <button
                  onClick={() => setShowDevLogin(true)}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors underline-offset-4 hover:underline"
                >
                  Log in if you are a developer or test user →
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Developer/Test User Login Section */}
              <div className="space-y-4">
                <div className="text-center space-y-2">
                  <h2 className="text-xl font-semibold text-foreground">
                    Developer / Test User Login
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Sign in with your approved Google account to access the platform.
                  </p>
                </div>

                <Button 
                  className="w-full h-12 text-base" 
                  variant="outline"
                  disabled={loading} 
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

                <p className="text-xs text-muted-foreground text-center">
                  Only approved developer and test user accounts can access the platform during beta.
                </p>
              </div>

              {/* Back to Waitlist */}
              <div className="text-center pt-2">
                <button
                  onClick={() => {
                    setShowDevLogin(false);
                    setError(null);
                  }}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors underline-offset-4 hover:underline"
                >
                  ← Back to waitlist
                </button>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground">
          By joining, you agree to receive updates about IceBreaker.
        </p>
      </div>
    </div>
  );
}
