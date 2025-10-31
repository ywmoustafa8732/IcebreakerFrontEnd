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
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border backdrop-blur-sm bg-card/80">
        <div className="container flex h-16 items-center justify-between">
          <div className="text-lg font-semibold text-primary">
            IceBreaker
          </div>
          {user ? (
            <Button asChild variant="outline">
              <Link href="/dashboard">Go to App</Link>
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center relative overflow-hidden">
        <section className="container grid gap-16 py-24 relative z-10">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
            <span className="inline-flex items-center rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              Academic Outreach, Automated
            </span>
            <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-6xl text-foreground">
              Connect with institutions faster with AI-generated insights and approvals built-in.
            </h1>
            <p className="text-balance text-muted-foreground text-lg">
              Helping universities find exceptional minds, faster.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              {user ? (
                <Button size="lg" asChild>
                  <Link href="/new">Go to App</Link>
                </Button>
              ) : (
                <Button size="lg" asChild>
                  <Link href="/sign-in">Get started</Link>
                </Button>
              )}
            </div>
          </div>

          <div id="features" className="grid gap-6 md:grid-cols-3">
            {benefits.map((benefit, idx) => (
              <Card key={benefit.title} className="border-border hover:border-primary/50 transition-all">
                <CardHeader>
                  <CardTitle>
                    {benefit.title}
                  </CardTitle>
                  <CardDescription>{benefit.description}</CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  Secure authentication, Firestore-backed workflows, and Gmail approvals help you deliver thoughtful outreach at scale.
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 bg-card/50 backdrop-blur-sm">
        <div className="container flex flex-col items-center gap-2 text-sm text-muted-foreground md:flex-row md:justify-between">
          <p>&copy; {new Date().getFullYear()} IceBreaker. Built for research and academic recruitment teams.</p>
          <div className="flex gap-4">
            <Link href="/sign-in" className="hover:text-primary transition-colors">Sign in</Link>
            <Link href="/settings" className="hover:text-primary transition-colors">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
