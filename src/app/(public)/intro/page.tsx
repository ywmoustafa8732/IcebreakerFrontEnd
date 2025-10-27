"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

const benefits = [
  {
    title: "AI-Powered Outreach",
    description: "Parse resumes with OpenAI and craft tailored outreach emails in minutes."
  },
  {
    title: "Google Workspace Integration",
    description: "Authenticate with Google and send or draft messages directly through Gmail."
  },
  {
    title: "Institution-Ready",
    description: "Maintain approval workflows and rate limits to stay compliant with academic policy."
  }
];

export default function IntroPage() {
  const { user, loading } = useFirebaseUser();

  // Show loading state while checking auth
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Show landing page regardless of auth status (anyone can view it)
  return (
    <div className="flex min-h-screen flex-col bg-black">
      <header className="border-b border-primary/20 backdrop-blur-sm bg-black/50">
        <div className="container flex h-16 items-center justify-between">
          <div className="text-lg font-semibold text-gradient-blue-purple">
            IceBreaker
          </div>
          {user ? (
            <Button asChild variant="outline">
              <Link href="/new">Go to App</Link>
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center relative overflow-hidden">
        {/* Animated gradient orbs in background */}
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{animationDelay: '1s'}}></div>
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-yellow-500/10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '2s'}}></div>
        
        <section className="container grid gap-16 py-24 relative z-10">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
            <span className="inline-flex items-center rounded-full gradient-blue-purple px-4 py-2 text-sm font-medium text-white glow-blue">
              Academic Outreach, Automated
            </span>
            <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-6xl bg-gradient-to-r from-blue-400 via-purple-400 to-yellow-400 bg-clip-text text-transparent">
              Connect with institutions faster with AI-generated insights and approvals built-in.
            </h1>
            <p className="text-balance text-gray-300 text-lg">
              IceBreaker pairs Firebase, Google, and OpenAI APIs to help academic programs discover, qualify, and engage candidates responsibly.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              {user ? (
                <Button size="lg" asChild className="gradient-blue-purple hover:opacity-90 text-white border-0 glow-blue">
                  <Link href="/new">Go to App</Link>
                </Button>
              ) : (
                <Button size="lg" asChild className="gradient-blue-purple hover:opacity-90 text-white border-0 glow-blue">
                  <Link href="/sign-in">Get started</Link>
                </Button>
              )}
            </div>
          </div>

          <div id="features" className="grid gap-6 md:grid-cols-3">
            {benefits.map((benefit, idx) => (
              <Card key={benefit.title} className="border-primary/30 bg-card/50 backdrop-blur-sm hover:border-primary/50 transition-all hover:glow-blue">
                <CardHeader>
                  <CardTitle className={idx === 0 ? "text-blue-400" : idx === 1 ? "text-purple-400" : "text-yellow-400"}>
                    {benefit.title}
                  </CardTitle>
                  <CardDescription className="text-gray-400">{benefit.description}</CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-gray-400">
                  Secure authentication, Firestore-backed workflows, and Gmail approvals help you deliver thoughtful outreach at scale.
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-primary/20 py-8 bg-black/50 backdrop-blur-sm">
        <div className="container flex flex-col items-center gap-2 text-sm text-gray-400 md:flex-row md:justify-between">
          <p>&copy; {new Date().getFullYear()} IceBreaker. Built for research and academic recruitment teams.</p>
          <div className="flex gap-4">
            <Link href="/sign-in" className="hover:text-blue-400 transition-colors">Sign in</Link>
            <Link href="/settings" className="hover:text-purple-400 transition-colors">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
