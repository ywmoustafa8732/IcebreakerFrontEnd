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
              Networking Made Easy
            </span>
            <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              Connect, Network, and Break the Ice
            </h1>
            <p className="text-balance text-muted-foreground text-lg md:text-xl max-w-2xl">
              Discover people, build your network, and send AI-powered outreach emails—all in one platform.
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
                  <CardTitle className="text-2xl md:text-3xl">Networking & Discovery</CardTitle>
                  <CardDescription className="text-base">
                    Build your profile, discover people, and engage in conversations
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 relative z-10">
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>Create your professional profile</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>Search and filter by research interests</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>Message and network with peers</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>Track conversations and connections</span>
                    </li>
                  </ul>
                  
                  {user ? (
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white" size="lg" asChild>
                      <Link href="/discover">
                        <Users className="mr-2 h-5 w-5" />
                        Start Networking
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
                  <CardTitle className="text-2xl md:text-3xl">AI Outreach Tool</CardTitle>
                  <CardDescription className="text-base">
                    Generate personalized research emails with AI and send via Gmail
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 relative z-10">
                  <ul className="space-y-3 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>Upload your resume for AI analysis</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>Search for professors and researchers</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>Generate tailored outreach emails with Claude AI</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>Send directly through your Gmail account</span>
                    </li>
                  </ul>
                  
                  {user ? (
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white" size="lg" asChild>
                      <Link href="/new">
                        <Sparkles className="mr-2 h-5 w-5" />
                        Use AI Tool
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
            <h2 className="text-center text-2xl font-semibold mb-12 text-foreground">
              Everything You Need to Network
            </h2>
            
            <div className="grid md:grid-cols-3 gap-6">
              <Card className="border-border">
                <CardHeader>
                  <Users className="h-10 w-10 text-primary mb-4" />
                  <CardTitle className="text-lg">Profile Discovery</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Search and filter profiles by research interests, school, and expertise. Find people who share your passions.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader>
                  <MessageCircle className="h-10 w-10 text-primary mb-4" />
                  <CardTitle className="text-lg">Direct Messaging</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Break the ice with thoughtful messages. Track conversations and build meaningful connections.
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardHeader>
                  <Sparkles className="h-10 w-10 text-primary mb-4" />
                  <CardTitle className="text-lg">AI-Powered Emails</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>
                    Generate personalized research outreach emails with Claude AI. Edit, approve, and send through Gmail.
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
              <CardTitle className="text-3xl">Ready to Start Networking?</CardTitle>
              <CardDescription className="text-base mt-2">
                Join IceBreaker and unlock your networking potential
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row justify-center gap-4">
              {user ? (
                <>
                  <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white" asChild>
                    <Link href="/discover">
                      <Users className="mr-2 h-5 w-5" />
                      Networking & Discovery
                    </Link>
                  </Button>
                  <Button size="lg" className="bg-purple-600 hover:bg-purple-700 text-white" asChild>
                    <Link href="/new">
                      <Sparkles className="mr-2 h-5 w-5" />
                      AI Outreach Tool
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
          <p>&copy; {new Date().getFullYear()} IceBreaker. Built for networking and research collaboration.</p>
          <div className="flex gap-4">
            {!user && (
              <Link href="/sign-in" className="hover:text-primary transition-colors">Sign in</Link>
            )}
            {user && (
              <Link href="/dashboard" className="hover:text-primary transition-colors">Dashboard</Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
