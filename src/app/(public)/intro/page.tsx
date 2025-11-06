"use client";

import Link from "next/link";
import { Users, Mail, ArrowRight, Sparkles, MessageCircle, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

export default function IntroPage() {
  const { user, loading } = useFirebaseUser();

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="border-b border-border backdrop-blur-sm bg-card/80 sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold text-primary">IceBreaker</span>
          </div>
          {user ? (
            <Button asChild>
              <Link href="/dashboard">Go to Dashboard</Link>
            </Button>
          ) : (
            <Button asChild variant="outline">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center">
        {/* Hero Section */}
        <section className="container py-16 md:py-24">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-8 text-center">
            <span className="inline-flex items-center rounded-full bg-primary/10 border border-primary/20 px-4 py-2 text-sm font-medium text-primary">
              Research Collaboration Platform
            </span>
            <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              Connect with Researchers & Find Opportunities
            </h1>
            <p className="text-balance text-muted-foreground text-lg md:text-xl max-w-2xl">
              Network with fellow researchers or send AI-powered academic outreach emails to professors and labs—built exclusively for research collaboration.
            </p>
          </div>
        </section>

        {/* Two Pathways Section */}
        <section className="container pb-24">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-3xl font-semibold mb-4 text-foreground">
              Two Powerful Ways to Network
            </h2>
            <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
              Choose the workflow that fits your needs—or use both!
            </p>
            
            <div className="grid md:grid-cols-2 gap-8">
              {/* Social & Discovery Path */}
              <Card className="border-2 hover:border-primary/50 hover:shadow-lg transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -translate-y-16 translate-x-16 group-hover:scale-150 transition-transform" />
                <CardHeader className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 rounded-full bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors">
                      <Users className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                  <CardTitle className="text-2xl md:text-3xl">Research Network</CardTitle>
                  <CardDescription className="text-base">
                    Connect with fellow researchers, share interests, and build your academic network
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 relative z-10">
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                      <span>Build your researcher profile</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                      <span>Find researchers by interests & expertise</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                      <span>Message and collaborate with peers</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                      <span>Build your research network</span>
                    </li>
                  </ul>
                  
                  {user ? (
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="lg" asChild>
                      <Link href="/discover">
                        <Users className="mr-2 h-5 w-5" />
                        Join Research Network
                      </Link>
                    </Button>
                  ) : (
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="lg" asChild>
                      <Link href="/sign-in">
                        Get Started
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* IceBreaker Outreach Path */}
              <Card className="border-2 hover:border-primary/50 hover:shadow-lg transition-all group relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full -translate-y-16 translate-x-16 group-hover:scale-150 transition-transform" />
                <CardHeader className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 rounded-full bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                      <Mail className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                    </div>
                  </div>
                  <CardTitle className="text-2xl md:text-3xl">Academic Outreach Tool</CardTitle>
                  <CardDescription className="text-base">
                    AI-powered email generation for reaching professors and research labs
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 relative z-10">
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-purple-600" />
                      <span>Upload CV/resume for AI analysis</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-purple-600" />
                      <span>Search for professors and labs worldwide</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-purple-600" />
                      <span>Generate personalized academic emails with AI</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-purple-600" />
                      <span>Send via Gmail with tracking</span>
                    </li>
                  </ul>
                  
                  {user ? (
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white" size="lg" asChild>
                      <Link href="/new">
                        <Sparkles className="mr-2 h-5 w-5" />
                        Use Outreach Tool
                      </Link>
                    </Button>
                  ) : (
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white" size="lg" asChild>
                      <Link href="/sign-in">
                        Get Started
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Features Overview */}
        <section className="container py-16 border-t border-border bg-card/30">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-center text-2xl font-semibold mb-4 text-foreground">
              Built for Research Collaboration
            </h2>
            <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
              Whether you're a student seeking research opportunities or building your academic network, IceBreaker has you covered
            </p>
            
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border-border">
                <CardHeader>
                  <Users className="h-10 w-10 text-blue-600 mb-4" />
                  <CardTitle className="text-lg">Researcher Discovery</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Find researchers by interests, expertise, and institution. Connect with peers working on similar problems.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader>
                  <Sparkles className="h-10 w-10 text-purple-600 mb-4" />
                  <CardTitle className="text-lg">AI Email Generation</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Generate personalized academic outreach emails to professors using Claude AI. Tailored to your background and their research.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader>
                  <MessageCircle className="h-10 w-10 text-blue-600 mb-4" />
                  <CardTitle className="text-lg">Academic Networking</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Message fellow students and researchers directly. Build collaborations and find research opportunities.
                  </CardDescription>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="container py-16">
          <Card className="max-w-4xl mx-auto border-2 border-primary/30 bg-primary/5">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl">Ready to Advance Your Research Career?</CardTitle>
              <CardDescription className="text-base mt-2">
                Join IceBreaker and start connecting with researchers and opportunities
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row justify-center gap-4">
              {user ? (
                <>
                  <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white" asChild>
                    <Link href="/discover">
                      <Users className="mr-2 h-5 w-5" />
                      Research Network
                    </Link>
                  </Button>
                  <Button size="lg" className="bg-purple-600 hover:bg-purple-700 text-white" asChild>
                    <Link href="/new">
                      <Sparkles className="mr-2 h-5 w-5" />
                      Outreach Tool
                    </Link>
                  </Button>
                </>
              ) : (
                <Button size="lg" asChild>
                  <Link href="/sign-in">
                    Sign in with Google
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border py-8 bg-card/50 backdrop-blur-sm">
        <div className="container flex flex-col items-center gap-2 text-sm text-muted-foreground md:flex-row md:justify-between">
          <p>&copy; {new Date().getFullYear()} IceBreaker. Built exclusively for academic research collaboration.</p>
          <div className="flex gap-4">
            {!user && (
              <Link href="/sign-in" className="hover:text-primary transition-colors">Sign in</Link>
            )}
            {user && (
              <>
                <Link href="/discover" className="hover:text-blue-600 transition-colors">Research Network</Link>
                <Link href="/new" className="hover:text-purple-600 transition-colors">Outreach Tool</Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
