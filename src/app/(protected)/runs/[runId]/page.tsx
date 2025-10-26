"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

type RunDetailsPageProps = {
  params: { runId: string };
};

type RunData = {
  id: string;
  runName: string;
  candidateName: string;
  candidateEmail: string;
  subject: string;
  body: string;
  summary: string;
  professorName: string;
  professorTitle: string;
  professorResearch: string;
  professorEmail?: string;
  professorUrl?: string;
  timestamp: string;
  status: string;
};

export default function RunDetailsPage({ params }: RunDetailsPageProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useFirebaseUser();
  const [run, setRun] = useState<RunData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingProfessor, setEditingProfessor] = useState(false);
  const [savingProfessor, setSavingProfessor] = useState(false);
  
  // Editable fields
  const [editedSubject, setEditedSubject] = useState("");
  const [editedBody, setEditedBody] = useState("");
  const [editedProfessorEmail, setEditedProfessorEmail] = useState("");

  useEffect(() => {
    const fetchRun = async () => {
      if (!user) return;
      
      setLoading(true);
      try {
        const response = await fetch(`/api/runs/${params.runId}?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          setRun(data.run);
          setEditedSubject(data.run.subject);
          setEditedBody(data.run.body);
          setEditedProfessorEmail(data.run.professorEmail || "");
        } else {
          console.error("Failed to fetch run");
          toast({
            title: "Error",
            description: "Failed to load run details",
            variant: "destructive"
          });
        }
      } catch (error) {
        console.error("Error fetching run:", error);
        toast({
          title: "Error",
          description: "An error occurred while loading the run",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchRun();
  }, [params.runId, user, toast]);

  const handleSave = async () => {
    if (!user || !run) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/runs/${params.runId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          subject: editedSubject,
          body: editedBody
        })
      });

      if (response.ok) {
        setRun({ ...run, subject: editedSubject, body: editedBody });
        setEditing(false);
        toast({
          title: "Saved!",
          description: "Your changes have been saved successfully."
        });
      } else {
        throw new Error("Failed to save");
      }
    } catch (error) {
      console.error("Error saving run:", error);
      toast({
        title: "Error",
        description: "Failed to save changes. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedSubject(run?.subject || "");
    setEditedBody(run?.body || "");
    setEditing(false);
  };

  const handleSaveProfessorEmail = async () => {
    if (!user || !run) return;

    setSavingProfessor(true);
    try {
      const response = await fetch(`/api/runs/${params.runId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          professorEmail: editedProfessorEmail
        })
      });

      if (response.ok) {
        setRun({ ...run, professorEmail: editedProfessorEmail });
        setEditingProfessor(false);
        toast({
          title: "Saved!",
          description: "Professor email has been updated successfully."
        });
      } else {
        throw new Error("Failed to save");
      }
    } catch (error) {
      console.error("Error saving professor email:", error);
      toast({
        title: "Error",
        description: "Failed to save professor email. Please try again.",
        variant: "destructive"
      });
    } finally {
      setSavingProfessor(false);
    }
  };

  const handleCancelProfessorEmail = () => {
    setEditedProfessorEmail(run?.professorEmail || "");
    setEditingProfessor(false);
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-muted-foreground">Loading run details...</p>
        </div>
      </AppShell>
    );
  }

  if (!run) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-screen gap-4">
          <p className="text-muted-foreground">Run not found</p>
          <Button asChild variant="outline">
            <Link href="/runs">Back to Runs</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title={run.runName}
          description={`Created ${new Date(run.timestamp).toLocaleDateString()}`}
          actions={
            <Button asChild variant="outline">
              <Link href="/runs">← Back to Runs</Link>
            </Button>
          }
        />

        {/* Professor Information */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Target Professor</CardTitle>
            {!editingProfessor ? (
              <Button onClick={() => setEditingProfessor(true)} size="sm" variant="outline">
                Edit Email
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button onClick={handleSaveProfessorEmail} size="sm" disabled={savingProfessor}>
                  {savingProfessor ? "Saving..." : "Save"}
                </Button>
                <Button onClick={handleCancelProfessorEmail} size="sm" variant="outline" disabled={savingProfessor}>
                  Cancel
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <span className="font-semibold text-lg">{run.professorName}</span>
            </div>
            <div className="text-sm">
              <span className="font-medium">Research Focus:</span> {run.professorResearch}
            </div>
            
            {/* Professor Email - Editable */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Professor Email (Optional):</label>
              {editingProfessor ? (
                <Input
                  type="email"
                  value={editedProfessorEmail}
                  onChange={(e) => setEditedProfessorEmail(e.target.value)}
                  placeholder="professor@university.edu"
                  className="max-w-md"
                />
              ) : run.professorEmail ? (
                <div className="text-sm">
                  <a 
                    href={`mailto:${run.professorEmail}`}
                    className="text-blue-600 hover:text-blue-800 underline"
                  >
                    {run.professorEmail}
                  </a>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">No email provided</p>
              )}
            </div>

            {run.professorUrl && (
              <div className="text-sm">
                <span className="font-medium">Profile:</span>{" "}
                <a 
                  href={run.professorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 underline inline-flex items-center gap-1"
                >
                  View Faculty Page
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Candidate Information */}
        <Card>
          <CardHeader>
            <CardTitle>Candidate Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div>
              <span className="font-medium">Name:</span> {run.candidateName || "N/A"}
            </div>
            <div>
              <span className="font-medium">Email:</span> {run.candidateEmail || "N/A"}
            </div>
            <div>
              <span className="font-medium">Status:</span>{" "}
              <span className="capitalize inline-flex items-center rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                {run.status}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Email Template */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Email Template</CardTitle>
            {!editing ? (
              <Button onClick={() => setEditing(true)} size="sm">
                Edit Email
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button onClick={handleSave} size="sm" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button onClick={handleCancel} size="sm" variant="outline" disabled={saving}>
                  Cancel
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Subject:</label>
              {editing ? (
                <Input
                  value={editedSubject}
                  onChange={(e) => setEditedSubject(e.target.value)}
                  placeholder="Email subject"
                />
              ) : (
                <p className="text-sm font-semibold border rounded-md p-3 bg-muted/30">
                  {run.subject}
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Body:</label>
              {editing ? (
                <Textarea
                  value={editedBody}
                  onChange={(e) => setEditedBody(e.target.value)}
                  placeholder="Email body"
                  rows={20}
                  className="font-mono text-sm"
                />
              ) : (
                <div className="whitespace-pre-wrap border rounded-md p-4 bg-muted/30 text-sm max-h-96 overflow-y-auto">
                  {run.body}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
