"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { Upload, CheckCircle2, MailCheck, MailX, Loader2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { getFirebaseAuth, getFirebaseStorage } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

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

export default function LandingFlowPage() {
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
  const [gmailConnected, setGmailConnected] = useState(false);
  const [checkingGmail, setCheckingGmail] = useState(false);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [generatingEmails, setGeneratingEmails] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generatedEmails, setGeneratedEmails] = useState<GeneratedEmail[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [generationError, setGenerationError] = useState<string | null>(null);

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
        const text = await extractTextFromPdf(file);
        setResumeText(text);
        setResumeSummary(text.substring(0, 400));
        setStep(2);
        toast({
          title: "Resume parsed",
          description: "We extracted the contents of your resume. Continue to sign in so we can save it."
        });
      } catch (error) {
        console.error("Failed to parse resume", error);
        setResumeFile(null);
        setResumeText("");
        toast({
          title: "Failed to read resume",
          description: "We couldn’t read that file. Make sure it’s a standard PDF and try again.",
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
      toast({
        title: "Signed in",
        description: "Resume will be saved to your account."
      });
    } catch (error) {
      console.error("Sign-in failed", error);
      toast({
        title: "Sign-in failed",
        description: "We couldn’t sign you in. Please try again.",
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

      await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          resumeText,
          fileUrl: url,
          fileName: resumeFile.name
        })
      });

      setResumeSaved(true);
      setStep(3);
      toast({
        title: "Resume saved",
        description: "Your resume is stored securely. Next, connect Gmail so we can prepare emails."
      });
    } catch (error) {
      console.error("Failed to save resume", error);
      toast({
        title: "Upload failed",
        description: "We couldn’t save your resume. Please try again.",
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

  const generateBatchEmails = useCallback(async () => {
    if (!user || !resumeText || !resumeUrl || generatingEmails) {
      return;
    }

    try {
      setGeneratingEmails(true);
      setGenerationError(null);
      setGenerationProgress(0);
      setGeneratedEmails([]);
      setProfessors([]);

      // Progressive generation: request single professors with small concurrency
      const desired = BATCH_SIZE;
      const concurrency = 3;

      let active = 0;
      let completed = 0;
      let stopped = false;

      const launch = async () => {
        if (stopped) return;
        if (completed + active >= desired) return;
        active++;
        try {
          const excludeNames = professors.map((p) => p.name);
          const resp = await fetch("/api/analyze-resume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "single",
              resumeText,
              userId: user.uid,
              topic: "professors aligned with this resume",
              excludeNames
            })
          });
          if (resp.ok) {
            const data = await resp.json().catch(() => ({}));
            const info = data?.info as any;
            // Accept both {info:{...}} or {success:true, info:{...}}
            if (info?.professorName || info?.name || data?.name) {
              // Adapt from single mode shape (info.*) to Professor type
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
              // Dedup on the client just in case
              setProfessors((prev) => {
                if (prev.some((p) => p.name === prof.name)) return prev;
                const next = [...prev, prof];
                setGenerationProgress(next.length);
                return next;
              });
            }
          }
        } catch (e) {
          // ignore individual failures; continue
        } finally {
          active--;
          completed++;
          if (completed < desired) {
            // launch next task
            launch();
          }
        }
      };

      // Prime the pool
      for (let i = 0; i < concurrency; i++) launch();

      // Wait until we hit desired or a timeout (safety 45s)
      const startedAt = Date.now();
      while (generationProgress < desired && Date.now() - startedAt < 45000) {
        // eslint-disable-next-line no-await-in-loop
        await new Promise((r) => setTimeout(r, 200));
        if (professors.length >= desired) break;
      }
      stopped = true;

      if (professors.length === 0) {
        toast({
          title: "No professors found",
          description: "We couldn’t find professors for your focus. Try adjusting the topic and retry.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Professors ready",
          description: `Found ${professors.length} professors aligned with your resume. Generate an email for any you like.`
        });
      }
    } catch (error) {
      console.error("Failed to generate professor list", error);
      setGenerationError(error instanceof Error ? error.message : "Failed to generate professors");
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "We couldn’t generate professors. Try again later.",
        variant: "destructive"
      });
    } finally {
      setGeneratingEmails(false);
    }
  }, [user, resumeText, resumeUrl, resumeSummary, generatingEmails, toast]);

  const handleGenerateEmailForProfessor = useCallback(
    async (prof: Professor) => {
      if (!user || !resumeText) return;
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

        setGeneratedEmails((prev) => [
          ...prev,
          {
            templateId,
            subject: email.subject,
            body: email.body,
            professorName: email.professorName || prof.name,
            professorTitle: email.professorTitle || prof.title,
            professorResearch: email.professorResearch || prof.research,
            professorEmail: email.professorEmail || prof.email,
            professorUrl: email.professorUrl || prof.url,
            status: "pending"
          }
        ]);

        toast({
          title: "Draft ready",
          description: `Created a draft for ${prof.name}. Review and send below.`
        });
      } catch (error) {
        console.error("Generate per-prof email failed", error);
        toast({
          title: "Couldn’t create email",
          description: error instanceof Error ? error.message : "Try again.",
          variant: "destructive"
        });
      }
    },
    [user, resumeText, resumeSummary, resumeUrl, toast]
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
        description: "We’ll skip this professor."
      });
    } catch (error) {
      console.error("Failed to decline draft", error);
      handleUpdateEmailDraft(email.templateId, { declining: false });
      toast({
        title: "Unable to decline",
        description: "We couldn’t remove this draft. Try again.",
        variant: "destructive"
      });
    }
  }, [user, handleUpdateEmailDraft, toast]);

  const handleSend = useCallback(async (email: GeneratedEmail) => {
    if (!user) return;

    try {
      handleUpdateEmailDraft(email.templateId, { sending: true });

      await fetch(`/api/runs/${email.templateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          subject: email.subject,
          body: email.body,
          professorEmail: email.professorEmail
        })
      });

      await fetch(`/api/runs/${email.templateId}/approve`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      const sendResponse = await fetch(`/api/runs/${email.templateId}/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (!sendResponse.ok) {
        const errorData = await sendResponse.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || "Failed to send email");
      }

      handleUpdateEmailDraft(email.templateId, { status: "sent", sending: false });
      toast({
        title: "Email sent",
        description: `Message sent to ${email.professorName || "the professor"}.`
      });
    } catch (error) {
      console.error("Failed to send email", error);
      handleUpdateEmailDraft(email.templateId, { sending: false });
      toast({
        title: "Sending failed",
        description: error instanceof Error ? error.message : "We couldn’t send that email.",
        variant: "destructive"
      });
    }
  }, [user, handleUpdateEmailDraft, toast]);

  useEffect(() => {
    if (!userLoading && user && resumeText && !resumeSaved) {
      saveResumeToFirebase();
    }
  }, [user, userLoading, resumeText, resumeSaved, saveResumeToFirebase]);

  useEffect(() => {
    if (!user || !resumeText) return;
    refreshGmailStatus();
  }, [user, resumeText, refreshGmailStatus]);

  useEffect(() => {
    if (gmailConnected && generatedEmails.length === 0 && !generatingEmails) {
      setStep(4);
      generateBatchEmails();
    }
  }, [gmailConnected, generatedEmails.length, generatingEmails, generateBatchEmails]);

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

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/40">
      <div className="mx-auto w-full max-w-5xl px-6 py-16">
        <header className="mb-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary">
            IceBreaker Automated Outreach
          </div>
          <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight sm:text-5xl">
            Upload, connect, and send research outreach in minutes
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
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
                  Upload your resume
                </CardTitle>
                <CardDescription>We’ll read your resume to understand your background and focus areas.</CardDescription>
              </div>
              {resumeStepComplete && <CheckCircle2 className="h-6 w-6 text-primary" />}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border border-dashed border-border bg-muted/20 p-6">
                <div className="flex flex-col items-center gap-4 text-center">
                  <Upload className="h-10 w-10 text-primary/80" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Upload a PDF resume. We’ll parse it locally before saving it to Firebase once you sign in.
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
                  {resumeName && (
                    <div className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">{resumeName}</span> parsed successfully.
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step 2 */}
          <Card className={`border ${step >= 2 ? "border-primary/40" : "border-border"} ${resumeStepComplete ? "" : "opacity-60 pointer-events-none"}`}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-sm font-semibold">
                    2
                  </span>
                  Sign in with Google
                </CardTitle>
                <CardDescription>We save your resume to your secure Firebase profile.</CardDescription>
              </div>
              {authStepComplete && <CheckCircle2 className="h-6 w-6 text-primary" />}
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Sign in so we can store your resume and keep track of outreach drafts tied to your account.
              </p>
              <Button size="lg" disabled={userLoading || !!user} onClick={handleGoogleSignIn}>
                {user ? "Signed in" : userLoading ? "Checking…" : "Sign in with Google"}
              </Button>
              {uploadingResume && (
                <div className="flex items-center gap-2 text-sm text-primary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading resume to your account…
                </div>
              )}
            </CardContent>
          </Card>

          {/* Step 3 */}
          <Card className={`border ${step >= 3 ? "border-primary/40" : "border-border"} ${(resumeStepComplete && authStepComplete) ? "" : "opacity-60 pointer-events-none"}`}>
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
                Connect the Gmail account you want to send outreach emails from. You can disconnect anytime from Google settings.
              </p>
              <Button
                size="lg"
                variant={gmailConnected ? "outline" : "default"}
                onClick={handleConnectGmail}
                disabled={checkingGmail || gmailConnected || connectingGmail}
              >
                {connectingGmail ? "Opening Google…" : gmailConnected ? "Gmail connected" : "Connect Gmail"}
              </Button>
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
                We generate outreach drafts to professors aligned with your background. Edit and send each one—or decline if it’s not relevant.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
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
                        <CardContent className="text-sm text-muted-foreground">
                          {p.research}
                        </CardContent>
                        <CardFooter className="flex justify-end">
                          <Button onClick={() => handleGenerateEmailForProfessor(p)}>Generate email</Button>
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
                        <p className="text-xs text-muted-foreground">
                          Sending from: {user?.email || "Your connected Gmail account"} · To: {email.professorEmail}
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

        <footer className="mt-16 border-t border-border pt-6 text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} IceBreaker. Built exclusively for academic outreach.
        </footer>
      </div>
    </div>
  );
}
