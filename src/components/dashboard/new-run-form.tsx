"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { getFirebaseAuth, getFirebaseStorage } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import { CampaignSelector } from "@/components/dashboard/campaign-selector";

type Candidate = {
  name?: string;
  email?: string;
  summary?: string;
  url?: string;
  resumeUrl?: string;
  emailDraft?: string | null;
  subject?: string;
  body?: string;
  professorName?: string;
  professorTitle?: string;
  professorResearch?: string;
  professorEmail?: string;
  professorUrl?: string;
};

type ResumeData = {
  text?: string;
  url: string;
  fileName?: string;
  cachedResume?: any;
};

export function NewRunForm() {
  const router = useRouter();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);
  const [runName, setRunName] = useState("");
  const [campaign, setCampaign] = useState("Uncategorized");
  const [saving, setSaving] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [targetGroup, setTargetGroup] = useState("");
  const [emailPurpose, setEmailPurpose] = useState("");
  const { toast } = useToast();
  const { user, loading: authLoading } = useFirebaseUser();

  const totalSteps = 5;

  // Handle Google sign-in (Step 1)
  const handleGoogleSignIn = async () => {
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

      toast({
        title: "Signed in!",
        description: "You can now proceed to upload your resume."
      });
    } catch (error) {
      console.error("Sign-in failed", error);
      toast({
        title: "Sign-in failed",
        description: "We couldn't sign you in. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Handle resume upload/selection (Step 2)
  const handleResumeConfirmed = (data: any) => {
    setResumeData({
      text: data.resumeText || data.extractedText,
      url: data.fileUrl || data.url,
      fileName: data.fileName,
      cachedResume: data.cachedResume
    });
    toast({
      title: "Resume ready!",
      description: "Click Next to continue to audience selection."
    });
  };

  // Handle audience input and trigger AI generation (Step 3 Next)
  const handleGenerateEmail = async () => {
    if (!resumeData?.text) {
      toast({
        title: "No resume text",
        description: "Please upload a resume first.",
        variant: "destructive"
      });
      return;
    }

    setGenerating(true);
    try {
      const response = await fetch("/api/analyze-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: resumeData.text,
          userId: user?.uid,
          targetGroup: targetGroup || undefined,
          emailPurpose: emailPurpose || undefined
        })
      });

      if (response.ok) {
        const data = await response.json();
        const info = data.info ?? {};
        
        setCandidate({
          url: resumeData.url,
          resumeUrl: resumeData.url,
          name: info.name,
          email: info.email,
          emailDraft: info.body || info.emailTemplate,
          subject: info.subject,
          body: info.body,
          summary: resumeData.text.substring(0, 200),
          professorName: info.professorName,
          professorTitle: info.professorTitle,
          professorResearch: info.professorResearch,
          professorEmail: info.professorEmail,
          professorUrl: info.professorUrl
        });

        toast({
          title: "Email generated!",
          description: "Review your personalized email template."
        });

        // Advance to Step 3
        setCurrentStep(3);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.details || "Failed to generate email");
      }
    } catch (error) {
      console.error("Error generating email:", error);
      toast({
        title: "Generation failed",
        description: error instanceof Error ? error.message : "Could not generate email template.",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };

  // Save to drafts (Step 4)
  const handleSaveToDrafts = async () => {
    if (!user) {
      toast({
        title: "Not authenticated",
        description: "Please sign in to create a run.",
        variant: "destructive"
      });
      return;
    }

    if (!candidate?.emailDraft) {
      toast({
        title: "No email template",
        description: "Please generate an email template first.",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          runName: runName || "Unnamed Run",
          campaign: campaign,
          candidateName: candidate.name,
          candidateEmail: candidate.email,
          emailTemplate: candidate.emailDraft,
          body: candidate.body || candidate.emailDraft,
          subject: candidate.subject,
          summary: candidate.summary,
          professorName: candidate.professorName,
          professorTitle: candidate.professorTitle,
          professorResearch: candidate.professorResearch,
          professorEmail: candidate.professorEmail,
          professorUrl: candidate.professorUrl,
          resumeUrl: candidate.resumeUrl || candidate.url
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || "Failed to save to drafts");
      }

      toast({
        title: "Saved to drafts!",
        description: `Your email template has been saved.`
      });

      // Redirect to dashboard
      router.push("/dashboard");
    } catch (error) {
      console.error(error);
      toast({
        title: "Failed to save",
        description: "Try again or contact your administrator.",
        variant: "destructive"
      });
      setSaving(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4 py-8">
              <div className="mx-auto w-20 h-20 rounded-full bg-primary flex items-center justify-center text-4xl mb-4 text-primary-foreground">
                🔐
              </div>
              <h3 className="text-2xl font-semibold text-foreground">Step 1: Sign In with Google</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Sign in with your Google account to get started. This allows us to save your progress and send emails on your behalf.
              </p>
            </div>

            {authLoading ? (
              <Card className="border-border bg-card backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-center gap-3 py-8">
                    <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
                    <p className="text-primary font-medium">Checking authentication...</p>
                  </div>
                </CardContent>
              </Card>
            ) : user ? (
              <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-2xl">✓</span>
                    <span className="font-semibold text-primary">Signed in</span>
                  </div>
                  <p className="text-sm text-foreground font-medium">{user.email}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    You're signed in! Click Next to continue to resume upload.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-border bg-card backdrop-blur-sm">
                <CardContent className="pt-6">
                  <Button
                    onClick={handleGoogleSignIn}
                    className="w-full"
                    size="lg"
                  >
                    <svg className="mr-2 h-5 w-5" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    Sign in with Google
                  </Button>
                  <p className="text-xs text-muted-foreground mt-4 text-center">
                    By signing in, you agree to our terms of service and privacy policy.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4 py-8">
              <div className="mx-auto w-20 h-20 rounded-full bg-primary flex items-center justify-center text-4xl mb-4 text-primary-foreground">
                📄
              </div>
              <h3 className="text-2xl font-semibold text-foreground">Step 2: Upload Your Resume</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Upload your resume so we can extract key information for your outreach campaign.
              </p>
            </div>
            
            {/* Simplified Resume Upload UI */}
            <SimpleResumeUploader onResumeReady={handleResumeConfirmed} />

            {resumeData && (
              <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-2xl">✓</span>
                    <span className="font-semibold text-primary">Resume ready</span>
                  </div>
                  {resumeData.fileName && (
                    <p className="text-sm text-foreground font-medium">{resumeData.fileName}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-2">
                    Your resume has been uploaded and processed. Click Next to continue.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4 py-8">
              <div className="mx-auto w-20 h-20 rounded-full bg-primary/80 flex items-center justify-center text-4xl mb-4 text-primary-foreground">
                🎯
              </div>
              <h3 className="text-2xl font-semibold text-foreground">Step 3: Choose Target Audience</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Tell us who you want to reach out to and what you'd like to achieve.
              </p>
            </div>

            <Card className="border-border bg-card backdrop-blur-sm">
              <CardHeader>
                <CardTitle>Audience Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="targetGroup" className="text-sm font-medium text-foreground">
                    Who do you want to email? *
                  </label>
                  <Input
                    id="targetGroup"
                    type="text"
                    placeholder="e.g., CS Professors at UC Berkeley, Investment Bankers at Goldman Sachs"
                    value={targetGroup}
                    onChange={(e) => setTargetGroup(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Describe your target audience (e.g., professors, recruiters, VCs)
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="emailPurpose" className="text-sm font-medium text-foreground">
                    What's the purpose of your email? *
                  </label>
                  <textarea
                    id="emailPurpose"
                    rows={4}
                    placeholder="e.g., I want to discuss research opportunities in machine learning, I'm looking for career advice in tech, I want to express interest in your lab"
                    value={emailPurpose}
                    onChange={(e) => setEmailPurpose(e.target.value)}
                    className="w-full rounded-md px-3 py-2 resize-none"
                  />
                  <p className="text-xs text-muted-foreground">
                    Describe what you want to achieve. The AI will craft your message based on this goal.
                  </p>
                </div>
              </CardContent>
            </Card>

            {generating && (
              <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-center gap-3 py-8">
                    <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full"></div>
                    <p className="text-primary font-medium">Generating your personalized email...</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        );
      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4 py-8">
              <div className="mx-auto w-20 h-20 rounded-full bg-primary/80 flex items-center justify-center text-4xl mb-4 text-primary-foreground">
                📝
              </div>
              <h3 className="text-2xl font-semibold text-foreground">Step 4: Review & Edit Email</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Review and edit the AI-generated email. Make any adjustments before launching.
              </p>
            </div>

            {candidate?.emailDraft ? (
              <div className="space-y-4">
                <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">✉️</span>
                        <CardTitle>Email Template (Editable)</CardTitle>
                      </div>
                      {candidate.professorName && (
                        <span className="px-2 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs">
                          To: {candidate.professorName}
                        </span>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {candidate.subject && (
                      <div>
                        <label htmlFor="edit-subject" className="text-sm font-medium text-foreground">
                          Subject Line
                        </label>
                        <Input
                          id="edit-subject"
                          type="text"
                          value={candidate.subject}
                          onChange={(e) => setCandidate(prev => prev ? { ...prev, subject: e.target.value } : null)}
                          className="mt-2 font-medium"
                          placeholder="Enter email subject"
                        />
                      </div>
                    )}
                    <div>
                      <label htmlFor="edit-body" className="text-sm font-medium text-foreground">
                        Email Body
                      </label>
                      <textarea
                        id="edit-body"
                        value={candidate.emailDraft}
                        onChange={(e) => {
                          const newBody = e.target.value;
                          setCandidate(prev => prev ? { 
                            ...prev, 
                            emailDraft: newBody,
                            body: newBody 
                          } : null);
                        }}
                        rows={16}
                        className="mt-2 w-full rounded-lg border border-border bg-background p-4 text-sm text-foreground font-mono resize-y focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder="Enter email body"
                      />
                      <p className="text-xs text-muted-foreground mt-2">
                        Edit the email directly. Changes will be saved when you proceed.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {candidate.professorName && (
                  <Card className="border-border bg-card backdrop-blur-sm">
                    <CardHeader>
                      <CardTitle className="text-sm">Target Recipient</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 text-sm">
                      <div>
                        <label htmlFor="edit-professor-name" className="text-sm font-medium text-foreground">
                          Name
                        </label>
                        <Input
                          id="edit-professor-name"
                          type="text"
                          value={candidate.professorName || ""}
                          onChange={(e) => setCandidate(prev => prev ? { ...prev, professorName: e.target.value } : null)}
                          className="mt-2"
                          placeholder="Recipient name"
                        />
                      </div>
                      {candidate.professorTitle && (
                        <div>
                          <label htmlFor="edit-professor-title" className="text-sm font-medium text-foreground">
                            Title
                          </label>
                          <Input
                            id="edit-professor-title"
                            type="text"
                            value={candidate.professorTitle || ""}
                            onChange={(e) => setCandidate(prev => prev ? { ...prev, professorTitle: e.target.value } : null)}
                            className="mt-2"
                            placeholder="Recipient title"
                          />
                        </div>
                      )}
                      <div>
                        <label htmlFor="edit-professor-email" className="text-sm font-medium text-foreground">
                          Email Address *
                        </label>
                        <Input
                          id="edit-professor-email"
                          type="email"
                          value={candidate.professorEmail || ""}
                          onChange={(e) => setCandidate(prev => prev ? { ...prev, professorEmail: e.target.value } : null)}
                          className="mt-2"
                          placeholder="recipient@example.com"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Edit the recipient email address. This will be used when sending the email.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <Card className="border-border bg-card backdrop-blur-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-center py-8 gap-3 text-muted-foreground">
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    <p>No email generated yet. Please go back to Step 2 and click Next.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        );
      case 5:
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4 py-8">
              <div className="mx-auto w-20 h-20 rounded-full bg-primary flex items-center justify-center text-4xl mb-4 text-primary-foreground">
                🚀
              </div>
              <h3 className="text-2xl font-semibold text-foreground">Step 5: Launch Your Email</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                Choose how you'd like to proceed with your outreach email.
              </p>
            </div>

            <Card className="border-border bg-card backdrop-blur-sm">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="run-name" className="text-sm font-medium text-foreground">
                      Email Title
                    </label>
                    <Input
                      id="run-name"
                      placeholder="e.g., Fall 2025 Fellowship Outreach"
                      value={runName}
                      onChange={(event) => setRunName(event.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Give this email a title for easy tracking
                    </p>
                  </div>

                  <CampaignSelector 
                    value={campaign} 
                    onChange={setCampaign} 
                    userId={user?.uid || ""} 
                  />

                  <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3 mt-6">
                    <h4 className="font-semibold text-foreground text-sm">Email Summary</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Candidate:</span>
                        <span className="text-foreground">{candidate?.name || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Target:</span>
                        <span className="text-foreground">{candidate?.professorName || "—"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Email Title:</span>
                        <span className="text-foreground">{runName || "Unnamed Email"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Status:</span>
                        <span className="text-primary">Ready to Launch</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
              <Card className="border-border bg-card hover:border-primary/30 transition-all">
                <CardHeader>
                  <CardTitle>Save to Drafts</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Save your email to the drafts section for review and approval later.
                  </p>
                  <Button
                    onClick={handleSaveToDrafts}
                    disabled={saving}
                    variant="outline"
                    className="w-full"
                  >
                    {saving ? "Saving..." : "Save to Drafts"}
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-border bg-card hover:border-primary/30 transition-all">
                <CardHeader>
                  <CardTitle>Send Now</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">
                    Send the email immediately (also saves to drafts).
                  </p>
                  <Button
                    onClick={handleSaveToDrafts}
                    disabled={saving}
                    className="w-full"
                  >
                    {saving ? "Sending..." : "Send Now"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const canAdvanceToNextStep = () => {
    switch (currentStep) {
      case 1:
        return !!user; // Must be signed in
      case 2:
        return !!resumeData;
      case 3:
        return targetGroup.trim().length > 0 && emailPurpose.trim().length > 0 && !generating;
      case 4:
        return !!candidate?.emailDraft;
      case 5:
        return true;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (currentStep === 3 && !candidate) {
      // Trigger AI generation when moving from Step 3
      handleGenerateEmail();
      return;
    }
    setCurrentStep(Math.min(totalSteps, currentStep + 1));
  };

  return (
    <div className="grid gap-6">
      {/* Progress Bar */}
      <Card className="border-border bg-card backdrop-blur-sm">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Step {currentStep} of {totalSteps}</span>
              <span>{Math.round((currentStep / totalSteps) * 100)}%</span>
            </div>
            <Progress value={(currentStep / totalSteps) * 100} />
            <div className="flex justify-between text-xs">
              {[1, 2, 3, 4, 5].map((step) => (
                <div
                  key={step}
                  className={`flex flex-col items-center gap-1 ${
                    step <= currentStep ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold ${
                      step < currentStep
                        ? "bg-primary text-primary-foreground"
                        : step === currentStep
                        ? "bg-primary/20 border-2 border-primary text-primary"
                        : "bg-card border-2 border-muted text-muted-foreground"
                    }`}
                  >
                    {step < currentStep ? "✓" : step}
                  </div>
                  <span className="hidden sm:block text-center">
                    {step === 1 ? "Sign In" : step === 2 ? "Upload" : step === 3 ? "Audience" : step === 4 ? "Review" : "Launch"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Step Content */}
      <Card className="border-border bg-card backdrop-blur-sm min-h-[500px]">
        <CardContent className="pt-6">
          {renderStepContent()}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
          disabled={currentStep === 1 || saving || generating}
        >
          ← Back
        </Button>
        {currentStep < totalSteps ? (
          <Button
            type="button"
            onClick={handleNext}
            disabled={!canAdvanceToNextStep() || saving || generating}
          >
            {generating && currentStep === 3 ? "Generating..." : "Next →"}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={handleSaveToDrafts}
            disabled={saving}
          >
            {saving ? "Completing..." : "Complete"}
          </Button>
        )}
      </div>
    </div>
  );
}

// Simplified Resume Uploader Component
function SimpleResumeUploader({ onResumeReady }: { onResumeReady: (data: any) => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [cachedResume, setCachedResume] = useState<any>(null);
  const [loadingCache, setLoadingCache] = useState(false);
  const [showUploadNew, setShowUploadNew] = useState(false);
  const [cacheChecked, setCacheChecked] = useState(false);
  const { toast } = useToast();
  const { user } = useFirebaseUser();

  // Load cached resume
  const loadCachedResume = useCallback(async () => {
    if (!user || cacheChecked) return;
    
    setLoadingCache(true);
    try {
      const response = await fetch(`/api/resumes?userId=${user.uid}`);
      if (response.ok) {
        const data = await response.json();
        if (data.hasResume && data.resume) {
          setCachedResume(data.resume);
          setShowUploadNew(false);
        } else {
          setShowUploadNew(true);
        }
      }
    } catch (error) {
      console.error("Failed to load cache:", error);
      setShowUploadNew(true);
    } finally {
      setLoadingCache(false);
      setCacheChecked(true);
    }
  }, [user, cacheChecked]);

  useEffect(() => {
    loadCachedResume();
  }, [loadCachedResume]);

  const useCachedResume = () => {
    if (!cachedResume) return;
    onResumeReady({
      resumeText: cachedResume.resumeText,
      fileUrl: cachedResume.fileUrl,
      fileName: cachedResume.fileName,
      cachedResume: cachedResume
    });
  };

  const extractTextFromPDF = async (file: File): Promise<string> => {
    const module = await import("pdfjs-dist");
    module.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
    
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await module.getDocument({ data: arrayBuffer }).promise;
    
    let fullText = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(" ");
      fullText += pageText + "\n\n";
    }
    
    return fullText.trim();
  };

  const handleUpload = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      toast({ title: "No file selected", variant: "destructive" });
      return;
    }

    if (!user) {
      toast({ title: "Sign in required", variant: "destructive" });
      return;
    }

    setUploading(true);
    try {
      const storage = getFirebaseStorage();
      const sanitizedName = file.name.replace(/\s+/g, "-");
      const filePath = `users/${user.uid}/resumes/${Date.now()}-${sanitizedName}`;
      const fileRef = ref(storage, filePath);
      
      const uploadTask = uploadBytesResumable(fileRef, file, {
        contentType: file.type,
        customMetadata: {
          userId: user.uid,
          originalFileName: file.name,
          uploadedAt: new Date().toISOString()
        }
      });
      
      await new Promise<void>((resolve, reject) => {
        uploadTask.on("state_changed", undefined, reject, () => resolve());
      });

      const url = await getDownloadURL(fileRef);
      
      setExtracting(true);
      const text = await extractTextFromPDF(file);
      
      onResumeReady({
        resumeText: text,
        fileUrl: url,
        fileName: file.name
      });

      // Cache the resume
      await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          resumeText: text,
          fileUrl: url,
          fileName: file.name
        })
      });
    } catch (error) {
      console.error("Upload failed:", error);
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
      setExtracting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {loadingCache && (
        <Card className="border-border bg-card backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-primary">
              <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full"></div>
              <p>Loading your previous resume...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {cachedResume && !showUploadNew && (
        <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-sm font-semibold text-primary flex items-center gap-2">
                <span className="text-lg">✓</span>
                Previous Resume Found
              </h3>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowUploadNew(true)}
                className="text-xs"
              >
                Upload New
              </Button>
            </div>
            <p className="text-sm text-foreground mb-2">{cachedResume.name || cachedResume.fileName}</p>
            <p className="text-xs text-muted-foreground mb-4">
              Uploaded: {new Date(cachedResume.uploadedAt).toLocaleDateString()}
            </p>
            <Button
              size="sm"
              disabled={uploading || extracting}
              onClick={useCachedResume}
              className="w-full"
            >
              {uploading || extracting ? "Processing..." : "Use This Resume"}
            </Button>
          </CardContent>
        </Card>
      )}

      {showUploadNew && (
        <Card className="border-border bg-card backdrop-blur-sm">
          <CardContent className="pt-6">
            <label className="block text-sm font-semibold text-foreground mb-3">
              Upload Resume (PDF or Word)
            </label>
            <Input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              disabled={uploading || extracting || loadingCache}
            />
            <Button
              onClick={handleUpload}
              disabled={uploading || extracting || loadingCache}
              className="w-full mt-4"
            >
              {uploading ? "Uploading..." : extracting ? "Extracting..." : "Upload Resume"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
