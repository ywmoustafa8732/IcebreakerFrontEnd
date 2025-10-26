"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InstitutionSelect } from "@/components/dashboard/institution-select";
import { ResumeUploader } from "@/components/resume/resume-uploader";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

type Candidate = {
  name?: string;
  email?: string;
  summary?: string;
  url?: string;
  emailDraft?: string | null;
  subject?: string;
  professorName?: string;
  professorTitle?: string;
  professorResearch?: string;
  professorEmail?: string;
  professorUrl?: string;
};

export function NewRunForm() {
  const [institution, setInstitution] = useState<string>();
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [runName, setRunName] = useState("");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useFirebaseUser();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    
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
        description: "Please upload a resume to generate an email template first.",
        variant: "destructive"
      });
      return;
    }
    
    setSaving(true);

    try {
      // Save the email template to Firestore
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          userId: user.uid,
          runName: runName || "Unnamed Run",
          candidateName: candidate.name,
          candidateEmail: candidate.email,
          emailTemplate: candidate.emailDraft,
          subject: candidate.subject,
          summary: candidate.summary,
          professorName: candidate.professorName,
          professorTitle: candidate.professorTitle,
          professorResearch: candidate.professorResearch,
          professorEmail: candidate.professorEmail,
          professorUrl: candidate.professorUrl
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Create run error:", errorData);
        
        if (errorData.instructions) {
          toast({
            title: errorData.error || "Failed to create run",
            description: errorData.details || "Please try again",
            variant: "destructive"
          });
          return;
        }
        
        throw new Error(errorData.details || "Failed to create run");
      }

      const data = await response.json();
      
      toast({
        title: "Run created successfully!",
        description: `Your email template has been saved. View it in the Runs tab.`
      });
      
      // Reset form
      setRunName("");
      setInstitution(undefined);
      setCandidate(null);
    } catch (error) {
      console.error(error);
      toast({
        title: "Failed to create run",
        description: "Try again or contact your administrator.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="grid gap-6" onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>Run details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <label htmlFor="run-name" className="text-sm font-medium">
              Run name
            </label>
            <Input
              id="run-name"
              placeholder="Fall 2025 Fellowship Outreach"
              value={runName}
              onChange={(event) => setRunName(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Target institution</label>
            <InstitutionSelect value={institution} onChange={setInstitution} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Candidate résumé</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <ResumeUploader onParsed={(data) => setCandidate(data)} />
          {candidate ? (
            <div className="rounded-md border bg-muted/40 p-4 text-sm">
              <p className="font-medium">{candidate.name}</p>
              <p className="text-muted-foreground">{candidate.email}</p>
              {candidate.summary ? <p className="mt-2 text-muted-foreground">{candidate.summary}</p> : null}
              {candidate.subject ? (
                <p className="mt-2 font-medium text-foreground">Subject: {candidate.subject}</p>
              ) : (
                <p className="mt-2 text-muted-foreground">Waiting for template subject…</p>
              )}
              {candidate.emailDraft ? (
                <details className="mt-3">
                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground">View generated outreach email</summary>
                  <div className="mt-2 whitespace-pre-wrap rounded-md border bg-background/70 p-3 text-xs">
                    {candidate.emailDraft}
                  </div>
                </details>
              ) : (
                <p className="mt-3 text-muted-foreground">Template generation in progress…</p>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Review and launch</CardTitle>
        </CardHeader>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Create run"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
