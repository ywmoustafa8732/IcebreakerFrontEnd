"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ResumeUploader } from "@/components/resume/resume-uploader";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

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

export function NewRunForm() {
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
      <Card className="border-blue-500/30 bg-card/50 backdrop-blur-sm hover:border-blue-500/50 transition-all">
        <CardHeader>
          <CardTitle className="text-blue-400 flex items-center gap-2">
            <span className="text-lg">📝</span>
            Run details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <label htmlFor="run-name" className="text-sm font-medium text-gray-300">
              Run name
            </label>
            <Input
              id="run-name"
              placeholder="Fall 2025 Fellowship Outreach"
              value={runName}
              onChange={(event) => setRunName(event.target.value)}
              className="bg-black/50 border-blue-500/30 text-white placeholder:text-gray-500 focus:border-blue-500 focus:ring-blue-500/50"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-purple-500/30 bg-card/50 backdrop-blur-sm hover:border-purple-500/50 transition-all">
        <CardHeader>
          <CardTitle className="text-purple-400 flex items-center gap-2">
            <span className="text-lg">👤</span>
            Candidate resume
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <ResumeUploader onParsed={(data) => setCandidate(data)} />
          {candidate ? (
            <div className="rounded-lg border border-green-500/30 bg-gradient-to-br from-green-500/5 to-blue-500/5 p-5 text-sm space-y-3">
              <div>
                <p className="font-semibold text-white text-base">{candidate.name}</p>
                <p className="text-gray-400 text-xs">{candidate.email}</p>
              </div>
              {candidate.summary && (
                <p className="text-gray-300 text-sm bg-black/30 rounded-md p-3">{candidate.summary}</p>
              )}
              {candidate.subject ? (
                <div className="bg-black/40 rounded-md p-3">
                  <span className="font-medium text-blue-400">Subject:</span>
                  <span className="text-white ml-2">{candidate.subject}</span>
                </div>
              ) : (
                <p className="text-gray-500 italic">Waiting for template subject…</p>
              )}
              {candidate.emailDraft ? (
                <details className="mt-3">
                  <summary className="cursor-pointer text-purple-400 hover:text-purple-300 font-medium">
                    📧 View generated outreach email
                  </summary>
                  <div className="mt-3 whitespace-pre-wrap rounded-lg border border-gray-700/50 bg-black/40 p-4 text-xs text-gray-300">
                    {candidate.emailDraft}
                  </div>
                </details>
              ) : (
                <p className="text-gray-500 italic flex items-center gap-2">
                  <div className="animate-spin h-4 w-4 border-2 border-purple-400 border-t-transparent rounded-full"></div>
                  Template generation in progress…
                </p>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-yellow-500/30 bg-card/50 backdrop-blur-sm hover:border-yellow-500/50 transition-all">
        <CardHeader>
          <CardTitle className="text-yellow-400 flex items-center gap-2">
            <span className="text-lg">🚀</span>
            Review and launch
          </CardTitle>
        </CardHeader>
        <CardFooter className="justify-end">
          <Button 
            type="submit" 
            disabled={saving}
            className="gradient-blue-purple hover:opacity-90 text-white border-0 glow-blue px-8"
          >
            {saving ? "Saving…" : "Create run"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
