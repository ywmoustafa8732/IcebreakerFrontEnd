"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useState, Suspense } from "react";

import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { Upload, CheckCircle2, MailCheck, MailX, Loader2, ArrowRight, Sparkles, FileText, Mail, Zap, Shield, Users, ChevronDown } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getFirebaseAuth, getFirebaseStorage } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { NavBar } from "@/components/core/nav-bar";

type GeneratedEmail = {
  templateId: string;
  subject: string;
  body: string;
  professorName?: string;
  professorTitle?: string;
  professorResearch?: string;
  professorEmail?: string;
  professorUrl?: string;
  status: "pending" | "sent" | "declined";
  sending?: boolean;
  declining?: boolean;
};

type Professor = {
  name: string;
  title?: string;
  research?: string;
  university?: string;
  qualifications?: string;
  location?: string;
  email?: string;
  url?: string;
  // Inline email generation
  generating?: boolean;
  generatedEmail?: {
    templateId: string;
    subject: string;
    body: string;
    professorEmail?: string;
    status: "pending" | "sent" | "declined";
    sending?: boolean;
  };
};

const ACCEPTED_FILES = ["application/pdf"];
const BATCH_SIZE = 10;

let pdfjsLib: typeof import("pdfjs-dist") | null = null;

if (typeof window !== "undefined") {
  import("pdfjs-dist").then((module) => {
    pdfjsLib = module;
    module.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
  });
}

async function extractTextFromPdf(file: File): Promise<string> {
  if (!pdfjsLib) {
    const module = await import("pdfjs-dist");
    pdfjsLib = module;
    module.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
  }

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(" ");
    fullText += pageText + "\n\n";
  }

  return fullText.trim();
}

// ============================================
// PUBLIC LANDING PAGE COMPONENT
// ============================================
function PublicLandingPage() {
  const router = useRouter();

  const features = [
    {
      icon: FileText,
      title: "Smart Resume Parsing",
      description: "Upload your CV and our AI extracts your research interests, skills, and academic background automatically.",
    },
    {
      icon: Users,
      title: "Professor Discovery",
      description: "We find professors whose research aligns with your interests from universities worldwide.",
    },
    {
      icon: Sparkles,
      title: "AI-Crafted Emails",
      description: "Generate personalized outreach emails that reference your specific experience and their research.",
    },
    {
      icon: Mail,
      title: "Gmail Integration",
      description: "Send emails directly from your connected Gmail account with one click.",
    },
    {
      icon: Zap,
      title: "Batch Outreach",
      description: "Generate and send multiple personalized emails in minutes, not hours.",
    },
    {
      icon: Shield,
      title: "You Stay in Control",
      description: "Review and edit every email before sending. Nothing goes out without your approval.",
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Upload Your Resume",
      description: "Upload your CV in PDF format. Our AI reads and understands your academic background, research interests, and experience.",
    },
    {
      number: "02",
      title: "Connect Gmail",
      description: "Link your Gmail account securely so emails are sent from your real address, building authentic relationships.",
    },
    {
      number: "03",
      title: "Discover Professors",
      description: "We search for professors whose research aligns with your interests and generate a curated list for you.",
    },
    {
      number: "04",
      title: "Review & Send",
      description: "Edit the AI-generated emails to your liking, then send them instantly through Gmail.",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary/8 rounded-full blur-[120px] -translate-y-1/2" />
          <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-secondary/8 rounded-full blur-[100px] translate-y-1/2" />
          <div className="absolute top-1/2 left-1/2 w-[800px] h-[400px] bg-accent/5 rounded-full blur-[150px] -translate-x-1/2 -translate-y-1/2 rotate-12" />
        </div>

        {/* Navigation */}
        <nav className="relative z-10 container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <span className="text-xl">🧊</span>
              </div>
              <span className="text-xl font-semibold tracking-tight">IceBreaker</span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Terms
              </Link>
              <Button onClick={() => router.push("/sign-in")} variant="default" size="sm">
                Get Started
              </Button>
            </div>
          </div>
        </nav>

        {/* Hero Content */}
        <div className="relative z-10 container mx-auto px-6 pt-16 pb-24 md:pt-24 md:pb-32">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-medium text-primary mb-8">
              <Sparkles className="h-4 w-4" />
              AI-Powered Academic Outreach
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 leading-[1.1]">
              Land Your Research
              <br />
              <span className="text-gradient-blue-purple">Position Faster</span>
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              Stop spending hours crafting cold emails. IceBreaker reads your resume, discovers aligned professors, 
              and generates personalized outreach emails that get responses.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Button 
                onClick={() => router.push("/sign-in")} 
                size="lg" 
                className="h-14 px-8 text-base font-medium gap-2 glow-blue"
              >
                Start Free
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button 
                onClick={() => document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })} 
                variant="ghost" 
                size="lg" 
                className="h-14 px-8 text-base font-medium gap-2"
              >
                See How It Works
                <ChevronDown className="h-4 w-4" />
              </Button>
            </div>

            {/* Social Proof */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span>Free to start</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span>No credit card required</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span>Works with any Gmail</span>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative Bottom Fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
      </div>

      {/* Features Section */}
      <section className="py-24 bg-muted/30">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              Everything You Need for Successful Outreach
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              From resume parsing to email delivery, we handle the tedious parts so you can focus on what matters.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {features.map((feature, index) => (
              <Card key={index} className="border border-border/50 bg-card/50 backdrop-blur-sm hover:border-primary/30 transition-all duration-300 group">
                <CardHeader>
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-24">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              How IceBreaker Works
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Four simple steps to transform your academic outreach from hours to minutes.
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="grid gap-8">
              {steps.map((step, index) => (
                <div key={index} className="flex gap-6 items-start group">
                  <div className="flex-shrink-0 w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    <span className="text-xl font-bold text-primary group-hover:text-primary-foreground">{step.number}</span>
                  </div>
                  <div className="pt-2">
                    <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-b from-muted/30 to-background">
        <div className="container mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-sm font-medium text-primary mb-6">
              <Mail className="h-4 w-4" />
              Ready to Start?
            </div>

            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-6">
              Your Next Research Opportunity
              <br />
              is One Email Away
            </h2>

            <p className="text-lg text-muted-foreground mb-10 max-w-xl mx-auto">
              Join students and researchers who are landing positions faster with AI-powered outreach.
            </p>

            <Button 
              onClick={() => router.push("/sign-in")} 
              size="lg" 
              className="h-14 px-10 text-base font-medium gap-2 glow-blue"
            >
              Get Started Free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <span className="text-sm">🧊</span>
              </div>
              <span className="text-sm text-muted-foreground">
                &copy; {new Date().getFullYear()} IceBreaker. Built for academic outreach.
              </span>
            </div>
            <div className="flex items-center gap-6">
              <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ============================================
// AUTHENTICATED DASHBOARD COMPONENT
// ============================================
function LandingFlowContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { user, loading: userLoading } = useFirebaseUser();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeName, setResumeName] = useState<string>("");
  const [resumeText, setResumeText] = useState<string>("");
  const [resumeSummary, setResumeSummary] = useState<string>("");
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [parsingResume, setParsingResume] = useState(false);
  const [resumeSaved, setResumeSaved] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [loadingCachedResume, setLoadingCachedResume] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);
  const [checkingGmail, setCheckingGmail] = useState(false);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [generatingEmails, setGeneratingEmails] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generatedEmails, setGeneratedEmails] = useState<GeneratedEmail[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [emailUsage, setEmailUsage] = useState<{ used: number; limit: number; remaining: number; plan: string } | null>(null);
  const [targetFilter, setTargetFilter] = useState<string>("");

  const handleResumeUpload = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) {
        return;
      }

      if (!ACCEPTED_FILES.includes(file.type)) {
        toast({
          title: "Unsupported file",
          description: "Upload your resume as a PDF document.",
          variant: "destructive"
        });
        return;
      }

      try {
        setParsingResume(true);
        setResumeFile(file);
        setResumeName(file.name);
        // Reset resumeSaved when uploading a new file
        setResumeSaved(false);
        setResumeUrl(null);
        const text = await extractTextFromPdf(file);
        setResumeText(text);
        setResumeSummary(text.substring(0, 400));
        setStep(3);
        toast({
          title: "Resume parsed",
          description: "We extracted the contents of your resume. It will be saved once you sign in."
        });
      } catch (error) {
        console.error("Failed to parse resume", error);
        setResumeFile(null);
        setResumeText("");
        toast({
          title: "Failed to read resume",
          description: "We couldn't read that file. Make sure it's a standard PDF and try again.",
          variant: "destructive"
        });
      } finally {
        setParsingResume(false);
      }
    },
    [toast]
  );

  const handleGoogleSignIn = useCallback(async () => {
    try {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
      setStep(2);
      toast({
        title: "Signed in",
        description: "You can now upload your resume."
      });
    } catch (error) {
      console.error("Sign-in failed", error);
      toast({
        title: "Sign-in failed",
        description: "We couldn't sign you in. Please try again.",
        variant: "destructive"
      });
    }
  }, [toast]);

  const handleSignOut = useCallback(async () => {
    try {
      const auth = getFirebaseAuth();
      await signOut(auth);
      // Reset all state
      setStep(1);
      setResumeFile(null);
      setResumeName("");
      setResumeText("");
      setResumeSummary("");
      setResumeUrl(null);
      setResumeSaved(false);
      setGmailConnected(false);
      setProfessors([]);
      setGeneratedEmails([]);
      toast({
        title: "Signed out",
        description: "You have been signed out successfully."
      });
      // Force reload to clear all state
      window.location.href = "/";
    } catch (error) {
      console.error("Sign-out failed", error);
      toast({
        title: "Sign-out failed",
        description: "We couldn't sign you out. Please try again.",
        variant: "destructive"
      });
    }
  }, [toast]);

  const saveResumeToFirebase = useCallback(async () => {
    if (!user || !resumeFile || !resumeText || resumeSaved || uploadingResume) {
      return;
    }

    try {
      setUploadingResume(true);
      const storage = getFirebaseStorage();
      const sanitizedName = resumeFile.name.replace(/\s+/g, "-");
      const storagePath = `users/${user.uid}/resumes/${Date.now()}-${sanitizedName}`;
      const fileRef = ref(storage, storagePath);
      const uploadTask = uploadBytesResumable(fileRef, resumeFile, {
        contentType: resumeFile.type,
        customMetadata: {
          userId: user.uid,
          originalFileName: resumeFile.name,
          uploadedAt: new Date().toISOString()
        }
      });

      await new Promise<void>((resolve, reject) => {
        uploadTask.on(
          "state_changed",
          undefined,
          (error) => reject(error),
          () => resolve()
        );
      });

      const url = await getDownloadURL(fileRef);
      setResumeUrl(url);

      const response = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          resumeText,
          fileUrl: url,
          fileName: resumeFile.name,
          email: user.email || "" // Include user's email
        })
      });

      // Parse response
      let result;
      try {
        result = await response.json();
      } catch (parseError) {
        console.error("Failed to parse resume save response:", parseError);
        // If response is ok but JSON parsing fails, still consider it a success
        // since the API might have saved it
        if (response.ok) {
          console.log("Response was OK, assuming save succeeded despite parse error");
          setResumeSaved(true);
          setStep(3);
          toast({
            title: "Resume saved",
            description: "Your resume is stored securely. Next, connect Gmail so we can prepare emails."
          });
          return;
        }
        throw new Error("Failed to save resume: Invalid response from server");
      }

      // Check response status
      if (!response.ok) {
        const errorMsg = result?.error || result?.details || `Failed to save resume: ${response.status}`;
        console.error("Resume save failed:", errorMsg);
        throw new Error(errorMsg);
      }

      // Check if save was successful (API returns success: true or resumeId)
      if (result.success === true || result.resumeId) {
        // Save was successful - this resume is now the most recent one
        console.log("✓ Resume saved successfully as most recent:", result.resumeId);
        setResumeSaved(true);
        setStep(3);
        toast({
          title: "Resume saved",
          description: "Your resume has been saved and will be used for all future email generation."
        });
      } else if (result.error) {
        // Explicit error from API
        throw new Error(result.error || result.details || "Failed to save resume");
      } else {
        // No explicit success or error, but response was OK - assume success
        // This handles edge cases where API might not return explicit success flag
        console.log("✓ Resume save response OK, assuming success");
        setResumeSaved(true);
        setStep(3);
        toast({
          title: "Resume saved",
          description: "Your resume has been saved and will be used for all future email generation."
        });
      }
    } catch (error) {
      console.error("Failed to save resume:", error);
      // Only show error if it's a real error, not a false positive
      const errorMessage = error instanceof Error ? error.message : String(error);
      toast({
        title: "Upload failed",
        description: errorMessage.includes("Invalid response") 
          ? "There was an issue saving your resume. Please try again."
          : `We couldn't save your resume: ${errorMessage}. Please try again.`,
        variant: "destructive"
      });
    } finally {
      setUploadingResume(false);
    }
  }, [resumeFile, resumeText, resumeSaved, uploadingResume, user, toast]);

  const refreshGmailStatus = useCallback(async () => {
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
        if (data.connected) {
          setStep(4);
        }
      }
    } catch (error) {
      console.error("Failed to check Gmail status", error);
    } finally {
      setCheckingGmail(false);
    }
  }, [user]);

  const handleConnectGmail = useCallback(async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in before connecting Gmail.",
        variant: "destructive"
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
        variant: "destructive"
      });
    }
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

    setConnectingGmail(true);
    try {
      const response = await fetch("/api/auth/gmail/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Failed to disconnect Gmail");
      }

      setGmailConnected(false);
      await refreshGmailStatus();
      toast({
        title: "Gmail disconnected",
        description: "Your Gmail account has been disconnected successfully.",
      });
    } catch (error) {
      console.error("Failed to disconnect Gmail", error);
      toast({
        title: "Disconnect failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setConnectingGmail(false);
    }
  }, [user, toast, refreshGmailStatus]);

  const generateBatchEmails = useCallback(async () => {
    if (!user || !resumeText || !resumeUrl || generatingEmails) {
      return;
    }

    // Check email usage limit before generating
    try {
      const usageResponse = await fetch(`/api/email/usage?userId=${user.uid}`);
      if (usageResponse.ok) {
        const usageData = await usageResponse.json();
        const { limit, remaining, plan } = usageData;
        
        // Check if user has reached their limit
        if (limit !== -1 && remaining <= 0) {
          toast({
            title: "Email limit reached",
            description: `You've reached your ${plan} plan limit of ${limit} emails. Please upgrade to continue generating emails.`,
            variant: "destructive",
          });
          return;
        }
        
        // Check if user has enough remaining for at least one email
        if (limit !== -1 && remaining < 1) {
          toast({
            title: "Insufficient email credits",
            description: `You have ${remaining} emails remaining. Please upgrade your plan to generate more emails.`,
            variant: "destructive",
          });
          return;
        }
      }
    } catch (error) {
      console.error("Failed to check email usage:", error);
      // Continue anyway, but log the error
    }

    try {
      setGeneratingEmails(true);
      setGenerationError(null);
      setGenerationProgress(0);
      setGeneratedEmails([]);
      setProfessors([]);

      const desired = BATCH_SIZE; // Always generate 10
      const concurrency = 3;
      const currentProfessors: Professor[] = [];
      let active = 0;
      let completed = 0;
      let stopped = false;
      let specificCount = 0;
      let broadCount = 0;
      const maxSpecificAttempts = 15; // Try harder to find specific ones first
      const maxBroadAttempts = 10; // Then try broader areas

      // Helper to normalize names for comparison (remove suffixes, extra spaces, etc.)
      const normalizeName = (name: string): string => {
        return name
          .toLowerCase()
          .replace(/\s+/g, " ")
          .replace(/\b(iii|ii|iv|jr|sr|ph\.?d\.?)\b/gi, "")
          .trim();
      };

      // Helper to check if two professors are duplicates
      const isDuplicate = (prof1: Professor, prof2: Professor): boolean => {
        // Check exact name match
        if (prof1.name === prof2.name) return true;
        
        // Check normalized name match (handles "Frank J. Doyle" vs "Frank J. Doyle III")
        if (normalizeName(prof1.name) === normalizeName(prof2.name)) return true;
        
        // Check email match (if both have emails)
        if (prof1.email && prof2.email && prof1.email.toLowerCase() === prof2.email.toLowerCase()) {
          return true;
        }
        
        // Check university + normalized name match
        if (prof1.university && prof2.university && 
            prof1.university.toLowerCase() === prof2.university.toLowerCase() &&
            normalizeName(prof1.name) === normalizeName(prof2.name)) {
          return true;
        }
        
        return false;
      };

      // Helper to get current professors list (always use the latest)
      const getCurrentProfessors = () => currentProfessors;
      const addProfessor = (prof: Professor) => {
        // Check for duplicates using improved logic
        if (!currentProfessors.some((p) => isDuplicate(p, prof))) {
          currentProfessors.push(prof);
          setProfessors([...currentProfessors]);
          setGenerationProgress(currentProfessors.length);
          return true;
        }
        return false;
      };

      // Phase 1: Find professors specifically aligned with resume
      const launchSpecific = async () => {
        const current = getCurrentProfessors();
        if (stopped || current.length >= desired) return;
        if (completed + active >= maxSpecificAttempts) return;
        active++;
        try {
          // Exclude both exact names and normalized names to prevent duplicates
          const excludeNames = current.map((p) => p.name);
          const excludeNormalizedNames = current.map((p) => normalizeName(p.name));
          // Use custom target filter if provided, otherwise default to resume-aligned
          const searchTopic = targetFilter.trim() 
            ? targetFilter.trim()
            : "professors aligned with this resume";
          
          const resp = await fetch("/api/analyze-resume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "single",
              resumeText,
              userId: user.uid,
              topic: searchTopic,
              excludeNames: [...excludeNames, ...excludeNormalizedNames]
            })
          });
          if (resp.ok) {
            const data = await resp.json().catch(() => ({}));
            const info = data?.info as any;
            if (info?.professorName || info?.name || data?.name) {
              const prof: Professor = {
                name: info.professorName || info.name,
                title: info.professorTitle || info.title,
                research: info.professorResearch || info.research,
                university: info.university,
                qualifications: info.qualifications,
                location: info.location,
                email: info.professorEmail || info.email,
                url: info.professorUrl || info.url
              };
              if (addProfessor(prof)) {
                specificCount++;
              }
            }
          }
        } catch (e) {
          // ignore individual failures; continue
        } finally {
          active--;
          completed++;
          const current = getCurrentProfessors();
          if (current.length < desired && completed < maxSpecificAttempts) {
            launchSpecific();
          }
        }
      };

      // Phase 2: Find professors in broader/similar areas if we need more
      const launchBroad = async () => {
        const current = getCurrentProfessors();
        if (stopped || current.length >= desired) return;
        if (broadCount >= maxBroadAttempts) return;
        active++;
        broadCount++;
        try {
          // Exclude both exact names and normalized names to prevent duplicates
          const excludeNames = current.map((p) => p.name);
          const excludeNormalizedNames = current.map((p) => normalizeName(p.name));
          
          // If user provided a target filter, keep using it; otherwise extract broad field from resume
          const broadTopic = targetFilter.trim() 
            ? targetFilter.trim()
            : resumeText.toLowerCase().includes("computer") || resumeText.toLowerCase().includes("cs") 
              ? "computer science professors"
              : resumeText.toLowerCase().includes("machine learning") || resumeText.toLowerCase().includes("ml")
              ? "machine learning and AI professors"
              : resumeText.toLowerCase().includes("data") || resumeText.toLowerCase().includes("analytics")
              ? "data science professors"
              : resumeText.toLowerCase().includes("engineering")
              ? "engineering professors"
              : "academic professors in similar research areas";
          
          const resp = await fetch("/api/analyze-resume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "single",
              resumeText,
              userId: user.uid,
              topic: broadTopic,
              excludeNames: [...excludeNames, ...excludeNormalizedNames]
            })
          });
          if (resp.ok) {
            const data = await resp.json().catch(() => ({}));
            const info = data?.info as any;
            if (info?.professorName || info?.name || data?.name) {
              const prof: Professor = {
                name: info.professorName || info.name,
                title: info.professorTitle || info.title,
                research: info.professorResearch || info.research,
                university: info.university,
                qualifications: info.qualifications,
                location: info.location,
                email: info.professorEmail || info.email,
                url: info.professorUrl || info.url
              };
              const added = addProfessor(prof);
              const current = getCurrentProfessors();
              if (current.length < desired) {
                if (added) {
                  launchBroad();
                } else {
                  launchBroad();
                }
              }
            } else {
              const current = getCurrentProfessors();
              if (current.length < desired) {
                launchBroad();
              }
            }
          } else {
            const current = getCurrentProfessors();
            if (current.length < desired) {
              launchBroad();
            }
          }
        } catch (e) {
          // ignore individual failures; continue
        } finally {
          active--;
          const current = getCurrentProfessors();
          if (current.length < desired && broadCount < maxBroadAttempts) {
            launchBroad();
          }
        }
      };

      // Start Phase 1: Specific professors
      for (let i = 0; i < concurrency; i++) launchSpecific();

      // Wait for Phase 1 to complete or timeout
      const phase1Start = Date.now();
      while (getCurrentProfessors().length < desired && Date.now() - phase1Start < 30000) {
        await new Promise((r) => setTimeout(r, 200));
        const current = getCurrentProfessors();
        if (completed >= maxSpecificAttempts || current.length >= desired) break;
      }

      // Phase 2: If we still need more, search broader areas
      const currentAfterPhase1 = getCurrentProfessors();
      if (currentAfterPhase1.length < desired) {
        console.log(`Found ${currentAfterPhase1.length} specific professors, searching broader areas for ${desired - currentAfterPhase1.length} more...`);
        active = 0;
        for (let i = 0; i < concurrency && getCurrentProfessors().length < desired; i++) {
          launchBroad();
        }

        // Wait for Phase 2
        const phase2Start = Date.now();
        while (getCurrentProfessors().length < desired && Date.now() - phase2Start < 30000) {
          await new Promise((r) => setTimeout(r, 200));
          const current = getCurrentProfessors();
          if (broadCount >= maxBroadAttempts || current.length >= desired) break;
        }
      }

      stopped = true;
      const finalProfessors = getCurrentProfessors();

      if (finalProfessors.length === 0) {
        toast({
          title: "No professors found",
          description: "We couldn't find professors for your focus. Try adjusting the topic and retry.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Professors ready",
          description: `Found ${finalProfessors.length} professors${specificCount < desired ? ` (${specificCount} specific, ${finalProfessors.length - specificCount} in similar areas)` : ""}. Generate an email for any you like.`
        });
      }
    } catch (error) {
      console.error("Failed to generate professor list", error);
      setGenerationError(error instanceof Error ? error.message : "Failed to generate professors");
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "We couldn't generate professors. Try again later.",
        variant: "destructive"
      });
    } finally {
      setGeneratingEmails(false);
    }
  }, [user, resumeText, resumeUrl, generatingEmails, toast, targetFilter]);

  const handleDeclineProfessor = useCallback((prof: Professor) => {
    setProfessors((prev) => prev.filter((p) => p.name !== prof.name));
    toast({
      title: "Professor declined",
      description: `${prof.name} has been removed from your list.`
    });
  }, [toast]);

  const handleUpdateInlineEmail = useCallback((profName: string, updates: Partial<NonNullable<Professor['generatedEmail']>>) => {
    setProfessors((prev) =>
      prev.map((p) =>
        p.name === profName && p.generatedEmail
          ? { ...p, generatedEmail: { ...p.generatedEmail, ...updates } }
          : p
      )
    );
  }, []);

  const handleSendInlineEmail = useCallback(
    async (prof: Professor) => {
      if (!user || !prof.generatedEmail) return;

      const email = prof.generatedEmail;

      // Validate recipient email
      if (!email.professorEmail || !email.professorEmail.includes("@")) {
        toast({
          title: "Invalid email address",
          description: "Please enter a valid recipient email address.",
          variant: "destructive"
        });
        return;
      }

      try {
        handleUpdateInlineEmail(prof.name, { sending: true });

        // Update the run with the latest email data
        const updateResponse = await fetch(`/api/runs/${email.templateId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user.uid,
            subject: email.subject,
            body: email.body,
            emailTemplate: email.body,
            professorEmail: email.professorEmail,
            professorName: prof.name,
            professorTitle: prof.title,
            professorResearch: prof.research
          })
        });

        if (!updateResponse.ok) {
          const errorData = await updateResponse.json().catch(() => ({}));
          throw new Error(errorData.details || errorData.error || "Failed to update email");
        }

        // Approve the run
        const approveResponse = await fetch(`/api/runs/${email.templateId}/approve`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.uid })
        });

        if (!approveResponse.ok) {
          const errorData = await approveResponse.json().catch(() => ({}));
          throw new Error(errorData.details || errorData.error || "Failed to approve email");
        }

        // Send via Gmail API
        const sendResponse = await fetch(`/api/runs/${email.templateId}/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.uid })
        });

        if (!sendResponse.ok) {
          const errorData = await sendResponse.json().catch(() => ({}));
          
          if (errorData.needsAuth) {
            toast({
              title: "Gmail connection required",
              description: "Please connect your Gmail account to send emails.",
              variant: "destructive"
            });
            return;
          }
          
          throw new Error(errorData.details || errorData.error || "Failed to send email");
        }

        handleUpdateInlineEmail(prof.name, { status: "sent", sending: false });
        toast({
          title: "Email sent successfully",
          description: `Message sent to ${email.professorEmail} via Gmail.`
        });
      } catch (error) {
        console.error("Failed to send email", error);
        handleUpdateInlineEmail(prof.name, { sending: false });
        toast({
          title: "Sending failed",
          description: error instanceof Error ? error.message : "We couldn't send that email.",
          variant: "destructive"
        });
      }
    },
    [user, handleUpdateInlineEmail, toast]
  );

  const handleDeclineInlineEmail = useCallback(
    async (prof: Professor) => {
      if (!user || !prof.generatedEmail) return;

      try {
        await fetch(`/api/templates?userId=${user.uid}&runId=${prof.generatedEmail.templateId}`, {
          method: "DELETE"
        });
        
        // Remove the generated email from the professor
        setProfessors((prev) =>
          prev.map((p) => (p.name === prof.name ? { ...p, generatedEmail: undefined } : p))
        );

        toast({
          title: "Draft removed",
          description: "Generate a new email if you change your mind."
        });
      } catch (error) {
        console.error("Failed to decline draft", error);
        toast({
          title: "Unable to decline",
          description: "We couldn't remove this draft. Try again.",
          variant: "destructive"
        });
      }
    },
    [user, toast]
  );

  // Fetch email usage
  const fetchEmailUsage = useCallback(async () => {
    if (!user) return;
    try {
      const response = await fetch(`/api/email/usage?userId=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        setEmailUsage(data);
      }
    } catch (error) {
      console.error("Failed to fetch email usage:", error);
    }
  }, [user]);

  const handleGenerateEmailForProfessor = useCallback(
    async (prof: Professor) => {
      if (!user || !resumeText) return;
      
      // Check email usage limit before generating
      try {
        const usageResponse = await fetch(`/api/email/usage?userId=${user.uid}`);
        if (usageResponse.ok) {
          const usageData = await usageResponse.json();
          const { limit, remaining, plan } = usageData;
          
          // Check if user has reached their limit
          if (limit !== -1 && remaining <= 0) {
            toast({
              title: "Email limit reached",
              description: `You've reached your ${plan} plan limit of ${limit} emails. Please upgrade to continue generating emails.`,
              variant: "destructive",
            });
            return;
          }
        }
      } catch (error) {
        console.error("Failed to check email usage:", error);
        // Continue anyway, but log the error
      }
      
      // Set generating state for this professor
      setProfessors((prev) =>
        prev.map((p) => (p.name === prof.name ? { ...p, generating: true } : p))
      );
      
      try {
        const resp = await fetch("/api/email/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user.uid,
            resumeText,
            professor: prof
          })
        });
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          
          // Handle email limit reached
          if (err.limitReached) {
            toast({
              title: "Email limit reached",
              description: err.details || "You've reached your monthly email limit. Please upgrade to continue.",
              variant: "destructive",
              action: (
                <Button
                  size="sm"
                  onClick={() => router.push("/pricing")}
                >
                  Upgrade
                </Button>
              ),
            });
            throw new Error(err.details || "Email limit reached");
          }
          
          throw new Error(err.details || "Failed to generate email");
        }
        const { email } = await resp.json();

        const saveResponse = await fetch("/api/templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user.uid,
            runName: `Auto outreach to ${prof.name}`,
            candidateName: user.displayName || "",
            candidateEmail: user.email || "",
            emailTemplate: email.body,
            body: email.body,
            subject: email.subject,
            summary: resumeSummary,
            professorName: email.professorName || prof.name,
            professorTitle: email.professorTitle || prof.title || "",
            professorResearch: email.professorResearch || prof.research || "",
            professorEmail: email.professorEmail || prof.email || "",
            professorUrl: email.professorUrl || prof.url || "",
            resumeUrl,
            campaign: "Automated Outreach"
          })
        });
        if (!saveResponse.ok) {
          const err = await saveResponse.json().catch(() => ({}));
          throw new Error(err.details || "Failed to store generated email");
        }
        const saveData = await saveResponse.json();
        const templateId = saveData.templateId;

        // Store email inline with professor instead of in separate array
        setProfessors((prev) =>
          prev.map((p) =>
            p.name === prof.name
              ? {
                  ...p,
                  generating: false,
                  generatedEmail: {
                    templateId,
                    subject: email.subject,
                    body: email.body,
                    professorEmail: email.professorEmail || prof.email || "",
                    status: "pending"
                  }
                }
              : p
          )
        );

        toast({
          title: "Draft ready",
          description: `Email generated for ${prof.name}. Review and edit inline.`
        });
        
        // Refresh email usage
        await fetchEmailUsage();
      } catch (error) {
        console.error("Generate per-prof email failed", error);
        setProfessors((prev) =>
          prev.map((p) => (p.name === prof.name ? { ...p, generating: false } : p))
        );
        toast({
          title: "Couldn't create email",
          description: error instanceof Error ? error.message : "Try again.",
          variant: "destructive"
        });
      }
    },
    [user, resumeText, resumeSummary, resumeUrl, toast, router, fetchEmailUsage]
  );

  const handleUpdateEmailDraft = useCallback(
    (templateId: string, updates: Partial<GeneratedEmail>) => {
      setGeneratedEmails((prev) =>
        prev.map((email) =>
          email.templateId === templateId ? { ...email, ...updates } : email
        )
      );
    },
    []
  );

  const handleDecline = useCallback(async (email: GeneratedEmail) => {
    if (!user) return;

    try {
      handleUpdateEmailDraft(email.templateId, { declining: true });
      await fetch(`/api/templates?userId=${user.uid}&runId=${email.templateId}`, {
        method: "DELETE"
      });
      handleUpdateEmailDraft(email.templateId, { status: "declined", declining: false });
      toast({
        title: "Draft removed",
        description: "We'll skip this professor."
      });
    } catch (error) {
      console.error("Failed to decline draft", error);
      handleUpdateEmailDraft(email.templateId, { declining: false });
      toast({
        title: "Unable to decline",
        description: "We couldn't remove this draft. Try again.",
        variant: "destructive"
      });
    }
  }, [user, handleUpdateEmailDraft, toast]);

  const handleSend = useCallback(async (email: GeneratedEmail) => {
    if (!user) return;

    // Validate recipient email
    if (!email.professorEmail || !email.professorEmail.includes("@")) {
      toast({
        title: "Invalid email address",
        description: "Please enter a valid recipient email address.",
        variant: "destructive"
      });
      return;
    }

    try {
      handleUpdateEmailDraft(email.templateId, { sending: true });

      // Update the run with the latest email data (including edited recipient email)
      const updateResponse = await fetch(`/api/runs/${email.templateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          subject: email.subject,
          body: email.body,
          emailTemplate: email.body,
          professorEmail: email.professorEmail,
          professorName: email.professorName,
          professorTitle: email.professorTitle,
          professorResearch: email.professorResearch
        })
      });

      if (!updateResponse.ok) {
        const errorData = await updateResponse.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Failed to update email");
      }

      // Approve the run
      const approveResponse = await fetch(`/api/runs/${email.templateId}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (!approveResponse.ok) {
        const errorData = await approveResponse.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Failed to approve email");
      }

      // Send via Gmail API
      const sendResponse = await fetch(`/api/runs/${email.templateId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (!sendResponse.ok) {
        const errorData = await sendResponse.json().catch(() => ({}));
        
        // Handle Gmail connection issues
        if (errorData.needsAuth) {
          toast({
            title: "Gmail connection required",
            description: "Please connect your Gmail account to send emails.",
            variant: "destructive"
          });
          return;
        }
        
        throw new Error(errorData.details || errorData.error || "Failed to send email");
      }

      handleUpdateEmailDraft(email.templateId, { status: "sent", sending: false });
      toast({
        title: "Email sent successfully",
        description: `Message sent to ${email.professorEmail} via Gmail.`
      });
    } catch (error) {
      console.error("Failed to send email", error);
      handleUpdateEmailDraft(email.templateId, { sending: false });
      toast({
        title: "Sending failed",
        description: error instanceof Error ? error.message : "We couldn't send that email.",
        variant: "destructive"
      });
    }
  }, [user, handleUpdateEmailDraft, toast]);

  // Load cached resume when user signs in
  const loadCachedResume = useCallback(async (): Promise<boolean> => {
    if (!user || loadingCachedResume) return false;
    
    setLoadingCachedResume(true);
    try {
      const response = await fetch(`/api/resumes?userId=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        if (data.hasResume && data.resume) {
          // Auto-load the cached resume
          setResumeText(data.resume.resumeText || "");
          setResumeSummary((data.resume.resumeText || "").substring(0, 400));
          setResumeUrl(data.resume.fileUrl || null);
          setResumeName(data.resume.fileName || data.resume.name || "Previous Resume");
          setResumeSaved(true);
          setStep(3); // Skip to Gmail connection step
          toast({
            title: "Resume loaded",
            description: "We found your previous resume. You can proceed to connect Gmail."
          });
          return true; // Indicate that a cached resume was found
        }
      }
    } catch (error) {
      console.error("Failed to load cached resume:", error);
    } finally {
      setLoadingCachedResume(false);
    }
    return false; // No cached resume found
  }, [user, loadingCachedResume, toast]);

  useEffect(() => {
    if (!userLoading && user && step === 1) {
      // Check for cached resume when user signs in
      loadCachedResume().then((hasCachedResume) => {
        // If no cached resume was found, advance to step 2 (upload)
        if (!hasCachedResume) {
          setStep(2);
        }
      });
    }
  }, [user, userLoading, step, loadCachedResume]);

  useEffect(() => {
    // Only save if user is signed in, has resume text, hasn't saved yet, and has a file to upload
    // (cached resumes are already saved, so we skip them)
    if (!userLoading && user && resumeText && !resumeSaved && resumeFile) {
      saveResumeToFirebase();
    }
  }, [user, userLoading, resumeText, resumeSaved, resumeFile, saveResumeToFirebase]);

  useEffect(() => {
    if (!user || !resumeText) return;
    refreshGmailStatus();
  }, [user, resumeText, refreshGmailStatus]);

  useEffect(() => {
    if (user) {
      fetchEmailUsage();
    }
  }, [user, fetchEmailUsage]);

  // Removed auto-generation - professors will only be generated when user clicks the button

  useEffect(() => {
    if (!searchParams) return;
    if (searchParams.get("gmailSuccess")) {
      setConnectingGmail(false);
      setGmailConnected(true);
      setStep(4);
      toast({
        title: "Gmail connected",
        description: "We can now send emails on your behalf."
      });
      router.replace("/");
    } else if (searchParams.get("gmailError")) {
      setConnectingGmail(false);
      toast({
        title: "Gmail connection failed",
        description: "Try connecting again.",
        variant: "destructive"
      });
      router.replace("/");
    }
  }, [searchParams, router, toast]);

  const resumeStepComplete = useMemo(() => Boolean(resumeText), [resumeText]);
  const authStepComplete = useMemo(() => Boolean(user), [user]);
  const gmailStepComplete = useMemo(() => gmailConnected, [gmailConnected]);

  // Show loading briefly while checking auth state
  if (userLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Show public landing page if not authenticated
  if (!user) {
    return <PublicLandingPage />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/40">
      <NavBar />
      <div className="mx-auto w-full max-w-5xl px-6 py-16">
        <header className="mb-16 text-center">
          {/* Badge and Usage - Stack on mobile, inline on desktop */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
              IceBreaker Automated Outreach
            </div>
            {user && (
              <div className="flex items-center gap-3">
                {emailUsage && (
                  <div className="text-sm text-muted-foreground">
                    {emailUsage.remaining === -1 ? (
                      <span className="text-primary font-medium">Unlimited</span>
                    ) : emailUsage.remaining === 0 || emailUsage.used >= emailUsage.limit ? (
                      <span className="text-destructive font-medium">
                        Limit reached - <button onClick={() => router.push("/pricing")} className="underline hover:text-destructive/80">upgrade</button>
                      </span>
                    ) : (
                      <span>
                        {emailUsage.used}/{emailUsage.limit} emails
                      </span>
                    )}
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={() => router.push("/pricing")}>
                  Pricing
                </Button>
              </div>
            )}
          </div>
          <h1 className="mt-6 text-balance text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight px-2">
            Upload, connect, and send research outreach in minutes
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto px-2">
            We read your resume, find professors working in your areas, and draft personalized outreach emails. Review them, edit the wording, and send directly via Gmail.
          </p>
        </header>

        <div className="grid gap-8">
          {/* Step 1 */}
          <Card className={`border ${step >= 1 ? "border-primary/40" : "border-border"}`}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-sm font-semibold">
                    1
                  </span>
                  Sign in with Google
                </CardTitle>
                <CardDescription>We save your resume to your secure profile.</CardDescription>
              </div>
              {authStepComplete && <CheckCircle2 className="h-6 w-6 text-primary" />}
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Sign in so we can store your resume and keep track of outreach drafts tied to your account.
              </p>
              {user ? (
                <div className="flex gap-3">
                  <Button size="lg" variant="outline" disabled={true} className="flex-1">
                    Signed in
                  </Button>
                  <Button size="lg" variant="destructive" onClick={handleSignOut}>
                    Sign out
                  </Button>
                </div>
              ) : (
                <Button size="lg" disabled={userLoading} onClick={handleGoogleSignIn} className="w-full">
                  {userLoading ? "Checking…" : "Sign in with Google"}
                </Button>
              )}
              {uploadingResume && (
                <div className="flex items-center gap-2 text-sm text-primary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading resume to your account…
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 2 */}
          <Card className={`border ${step >= 2 ? "border-primary/40" : "border-border"} ${authStepComplete ? "" : "opacity-60 pointer-events-none"}`}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-sm font-semibold">
                    2
                  </span>
                  Upload your resume
                </CardTitle>
                <CardDescription>We'll read your resume to understand your background and focus areas.</CardDescription>
              </div>
              {resumeStepComplete && <CheckCircle2 className="h-6 w-6 text-primary" />}
            </CardHeader>
            <CardContent className="space-y-4">
              {loadingCachedResume ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-primary">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Checking for previous resume…
                </div>
              ) : resumeStepComplete ? (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-6">
                  <div className="flex flex-col items-center gap-4 text-center">
                    <CheckCircle2 className="h-10 w-10 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">{resumeName}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Your resume is ready. You can proceed to connect Gmail or upload a new resume.
                      </p>
                    </div>
                    <div>
                      <Input
                        type="file"
                        accept=".pdf"
                        disabled={parsingResume}
                        onChange={handleResumeUpload}
                        className="hidden"
                        id="resume-upload-input"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => document.getElementById("resume-upload-input")?.click()}
                        disabled={parsingResume}
                      >
                        Upload New Resume
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border bg-muted/20 p-6">
                  <div className="flex flex-col items-center gap-4 text-center">
                    <Upload className="h-10 w-10 text-primary/80" />
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Upload a PDF resume. We'll parse it and save it securely.
                      </p>
                    </div>
                    <Input
                      type="file"
                      accept=".pdf"
                      disabled={parsingResume}
                      onChange={handleResumeUpload}
                    />
                    {parsingResume && (
                      <div className="flex items-center gap-2 text-sm text-primary">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Reading resume…
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 3 */}
          <Card className={`border ${step >= 3 ? "border-primary/40" : "border-border"} ${(authStepComplete && resumeStepComplete) ? "" : "opacity-60 pointer-events-none"}`}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-sm font-semibold">
                    3
                  </span>
                  Connect Gmail
                </CardTitle>
                <CardDescription>Send outreach emails directly from your account with one click.</CardDescription>
              </div>
              {gmailStepComplete && <CheckCircle2 className="h-6 w-6 text-primary" />}
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Connect the Gmail account you want to send outreach emails from. You can disconnect anytime.
              </p>
              <div className="flex gap-3">
                {gmailConnected ? (
                  <>
                    <Button
                      size="lg"
                      variant="outline"
                      disabled={true}
                      className="flex-1"
                    >
                      <MailCheck className="h-4 w-4 mr-2" />
                      Gmail connected
                    </Button>
                    <Button
                      size="lg"
                      variant="destructive"
                      onClick={handleDisconnectGmail}
                      disabled={connectingGmail || checkingGmail}
                    >
                      {connectingGmail ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Disconnecting...
                        </>
                      ) : (
                        <>
                          <MailX className="h-4 w-4 mr-2" />
                          Disconnect
                        </>
                      )}
                    </Button>
                  </>
                ) : (
                  <Button
                    size="lg"
                    variant="default"
                    onClick={handleConnectGmail}
                    disabled={checkingGmail || connectingGmail}
                    className="w-full"
                  >
                    {connectingGmail ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Opening Google…
                      </>
                    ) : (
                      "Connect Gmail"
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Step 4 */}
          <Card className={`border ${step >= 4 ? "border-primary/40" : "border-border"} ${(resumeStepComplete && authStepComplete && gmailStepComplete) ? "" : "opacity-60 pointer-events-none"}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-sm font-semibold">
                  4
                </span>
                Review, edit, and send
              </CardTitle>
              <CardDescription>
                We generate outreach drafts to professors aligned with your background. Edit and send each one—or decline if it's not relevant.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {!professors.length && !generatingEmails && !generationError && (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-6 space-y-4">
                  {/* Optional Target Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Target Search (Optional)
                    </label>
                    <Input
                      placeholder="e.g., UMD professors, investment banking, Larry Herman from UMD..."
                      value={targetFilter}
                      onChange={(e) => setTargetFilter(e.target.value)}
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                      Leave blank to find professors aligned with your resume, or specify a university, industry, or even a specific professor name.
                    </p>
                  </div>
                  
                  <div className="text-center">
                    <Button
                      onClick={() => generateBatchEmails()}
                      disabled={!resumeText || !user || generatingEmails}
                      size="lg"
                    >
                      {generatingEmails ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Generating...
                        </>
                      ) : (
                        "Generate Professors"
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {generatingEmails && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-6 text-center text-sm text-primary">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Generating professors ({generationProgress}/{BATCH_SIZE})…
                  </div>
                </div>
              )}

              {generationError && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                  {generationError}
                  <Button
                    onClick={() => generateBatchEmails()}
                    variant="outline"
                    size="sm"
                    className="mt-2"
                  >
                    Try Again
                  </Button>
                </div>
              )}

              {professors.length > 0 && (
                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground">Select any professor to generate a personalized draft.</div>
                  <div className="grid gap-4">
                    {professors.map((p, idx) => (
                      <Card key={`${p.name}-${idx}`} className="border border-border/70 bg-card/80">
                        <CardHeader>
                          <CardTitle className="text-lg">
                            {p.name} <span className="text-sm text-muted-foreground">{p.title}</span>
                          </CardTitle>
                          <CardDescription className="text-xs">
                            {p.university}{p.location ? ` • ${p.location}` : ""}{p.qualifications ? ` • ${p.qualifications}` : ""}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="text-sm text-muted-foreground">
                            {p.research}
                          </div>
                          
                          {/* Show inline email editor if generated */}
                          {p.generatedEmail && (
                            <div className="space-y-4 pt-4 border-t border-border/50">
                              <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">Subject</label>
                                <Input
                                  value={p.generatedEmail.subject}
                                  onChange={(e) => handleUpdateInlineEmail(p.name, { subject: e.target.value })}
                                  disabled={p.generatedEmail.status !== "pending"}
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">Email body</label>
                                <Textarea
                                  value={p.generatedEmail.body}
                                  rows={12}
                                  onChange={(e) => handleUpdateInlineEmail(p.name, { body: e.target.value })}
                                  disabled={p.generatedEmail.status !== "pending"}
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-medium text-foreground">Recipient Email *</label>
                                <Input
                                  type="email"
                                  value={p.generatedEmail.professorEmail || ""}
                                  onChange={(e) => handleUpdateInlineEmail(p.name, { professorEmail: e.target.value })}
                                  disabled={p.generatedEmail.status !== "pending"}
                                  placeholder="recipient@example.com"
                                />
                              </div>
                              {p.generatedEmail.status === "sent" && (
                                <div className="inline-flex items-center gap-1 text-sm text-primary">
                                  <MailCheck className="h-4 w-4" /> Email sent successfully
                                </div>
                              )}
                            </div>
                          )}
                        </CardContent>
                        <CardFooter className="flex justify-end gap-2">
                          {!p.generatedEmail ? (
                            <>
                              <Button 
                                variant="outline" 
                                onClick={() => handleDeclineProfessor(p)}
                                disabled={p.generating || generatingEmails}
                              >
                                Decline
                              </Button>
                              <Button 
                                onClick={() => handleGenerateEmailForProfessor(p)}
                                disabled={p.generating || generatingEmails || professors.length < BATCH_SIZE}
                                title={generatingEmails || professors.length < BATCH_SIZE ? "Wait for all professors to be generated" : ""}
                              >
                                {p.generating ? (
                                  <><Loader2 className="h-4 w-4 animate-spin mr-2" />Generating...</>
                                ) : generatingEmails || professors.length < BATCH_SIZE ? (
                                  "Waiting for professors..."
                                ) : "Generate email"}
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button 
                                variant="ghost" 
                                onClick={() => handleDeclineInlineEmail(p)}
                                disabled={p.generatedEmail.status !== "pending"}
                              >
                                Remove draft
                              </Button>
                              <Button 
                                onClick={() => handleSendInlineEmail(p)}
                                disabled={p.generatedEmail.status !== "pending" || p.generatedEmail.sending}
                              >
                                {p.generatedEmail.sending ? (
                                  <><Loader2 className="h-4 w-4 animate-spin mr-2" />Sending...</>
                                ) : "Send email"}
                              </Button>
                            </>
                          )}
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {generatedEmails.length > 0 ? (
                <div className="space-y-6">
                  {generatedEmails.map((email) => (
                    <Card key={email.templateId} className="border border-border/70 bg-card/80">
                      <CardHeader>
                        <CardTitle className="text-lg">
                          {email.professorName || "Professor"}{" "}
                          <span className="text-sm text-muted-foreground">
                            {email.professorTitle}
                          </span>
                        </CardTitle>
                        <CardDescription className="text-xs">
                          {email.professorResearch || "Research focus inferred from their public profile."}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-foreground">Subject</label>
                          <Input
                            value={email.subject}
                            onChange={(event) => handleUpdateEmailDraft(email.templateId, { subject: event.target.value })}
                            disabled={email.status !== "pending"}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-foreground">Email body</label>
                          <Textarea
                            value={email.body}
                            rows={12}
                            onChange={(event) => handleUpdateEmailDraft(email.templateId, { body: event.target.value })}
                            disabled={email.status !== "pending"}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-foreground">Recipient Email Address *</label>
                          <Input
                            type="email"
                            value={email.professorEmail || ""}
                            onChange={(event) => handleUpdateEmailDraft(email.templateId, { professorEmail: event.target.value })}
                            disabled={email.status !== "pending"}
                            placeholder="recipient@example.com"
                          />
                          <p className="text-xs text-muted-foreground">
                            Edit the recipient email address. This will be used when sending the email.
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Sending from: {user?.email || "Your connected Gmail account"}
                        </p>
                      </CardContent>
                      <CardFooter className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs text-muted-foreground">
                          {email.status === "sent" && (
                            <span className="inline-flex items-center gap-1 text-primary">
                              <MailCheck className="h-4 w-4" /> Sent
                            </span>
                          )}
                          {email.status === "declined" && (
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                              <MailX className="h-4 w-4" /> Declined
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Button
                            variant="ghost"
                            disabled={email.status !== "pending" || email.declining}
                            onClick={() => handleDecline(email)}
                          >
                            {email.declining ? "Removing…" : "Decline"}
                          </Button>
                          <Button
                            disabled={email.status !== "pending" || email.sending}
                            onClick={() => handleSend(email)}
                          >
                            {email.sending ? "Sending…" : "Send email"}
                          </Button>
                        </div>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              ) : !generatingEmails && !generationError ? (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-6 text-center text-sm text-muted-foreground">
                  Complete the steps above to automatically generate outreach emails tailored to your resume.
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <footer className="mt-16 border-t border-border pt-6 text-center text-xs text-muted-foreground space-y-2">
          <div>
            &copy; {new Date().getFullYear()} IceBreaker. Built exclusively for academic outreach.
          </div>
          <div>
            <Link href="/privacy" className="hover:text-foreground underline">
              Privacy Policy
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function LandingFlowPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/40 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    }>
      <LandingFlowContent />
    </Suspense>
  );
}
