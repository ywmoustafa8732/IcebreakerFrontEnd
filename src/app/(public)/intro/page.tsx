"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

const benefits = [
  {
    title: "AI-Powered Outreach",
    description: "Parse résumés with OpenAI and craft tailored outreach emails in minutes."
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
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-background via-background/60 to-muted/40">
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2 text-lg font-semibold">
            <span className="rounded bg-primary px-2 py-1 text-primary-foreground">Ice</span>
            <span>Breaker</span>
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

      <main className="flex flex-1 flex-col justify-center">
        <section className="container grid gap-16 py-24">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
              Academic Outreach, Automated
            </span>
            <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">
              Connect with institutions faster with AI-generated insights and approvals built-in.
            </h1>
            <p className="text-balance text-muted-foreground">
              Ice Breaker pairs Firebase, Google, and OpenAI APIs to help academic programs discover, qualify, and engage candidates responsibly.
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
              <Button size="lg" variant="outline" asChild>
                <Link href="#features">Explore features</Link>
              </Button>
            </div>
          </div>

          <div id="features" className="grid gap-6 md:grid-cols-3">
            {benefits.map((benefit) => (
              <Card key={benefit.title} className="border-muted">
                <CardHeader>
                  <CardTitle>{benefit.title}</CardTitle>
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

      <footer className="border-t py-8">
        <div className="container flex flex-col items-center gap-2 text-sm text-muted-foreground md:flex-row md:justify-between">
          <p>&copy; {new Date().getFullYear()} Ice Breaker. Built for research and academic recruitment teams.</p>
          <div className="flex gap-4">
            <Link href="/sign-in" className="hover:text-foreground">Sign in</Link>
            <Link href="/settings" className="hover:text-foreground">Settings</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
