"use client";

import Link from "next/link";
import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";

import { AppShell } from "@/components/core/app-shell";
import { PageHeader } from "@/components/core/page-header";
import { OnboardingWalkthrough } from "@/components/onboarding/onboarding-walkthrough";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import type { GeneratedTemplate } from "@/types/generated-template";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

type TemplatesResponse = {
  templates: GeneratedTemplate[];
};

async function fetchTemplates(userId: string): Promise<TemplatesResponse> {
  const response = await fetch(`/api/templates?userId=${userId}`, {
    cache: "no-store"
  });

  if (!response.ok) {
    const errorData = await response.json();
    console.error("Failed to fetch templates:", errorData);
    throw new Error(errorData.details || "Failed to load templates");
  }

  return response.json();
}

const getStatusBadge = (status: string) => {
  switch (status?.toLowerCase()) {
    case "draft":
      return (
        <Badge variant="secondary">
          Draft
        </Badge>
      );
    case "approved":
      return (
        <Badge variant="outline">
          Approved
        </Badge>
      );
    case "sent":
      return (
        <Badge className="bg-primary/10 text-primary border-primary/20">
          Sent
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary">
          {status || "Unknown"}
        </Badge>
      );
  }
};

export default function DashboardPage() {
  const { user, loading: authLoading } = useFirebaseUser();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);

  const { data, isLoading, isError, error } = useQuery<TemplatesResponse>({
    queryKey: ["templates", user?.uid],
    queryFn: () => fetchTemplates(user!.uid),
    enabled: !!user,
    refetchInterval: 30_000
  });

  // Filter out runs that have no email content (skipped runs or empty emails)
  const templates = useMemo(() => {
    return (data?.templates ?? []).filter((template) => {
      return template.status !== "skipped_no_email" && 
             template.subject && 
             template.body;
    });
  }, [data?.templates]);

  // Filter templates based on search query
  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) {
      return templates;
    }

    const query = searchQuery.toLowerCase();
    return templates.filter((template) => {
      // Search in multiple fields
      const searchFields = [
        template.runName,
        template.candidateName,
        template.candidateEmail,
        template.professorName,
        template.professorTitle,
        template.professorResearch,
        template.professorEmail,
        template.professorUrl,
        template.subject,
        template.body,
        template.summary
      ];

      return searchFields.some((field) => field?.toLowerCase().includes(query));
    });
  }, [templates, searchQuery]);

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [runToDelete, setRunToDelete] = useState<GeneratedTemplate | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async ({ userId, runId }: { userId: string; runId: string }) => {
      const response = await fetch(`/api/templates?userId=${userId}&runId=${runId}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || "Failed to delete run");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates", user?.uid] });
      toast({
        title: "Run deleted",
        description: "The run has been removed successfully."
      });
      setRunToDelete(null);
    },
    onError: (error) => {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Failed to delete run",
        variant: "destructive"
      });
    }
  });

  const handleDeleteClick = (e: React.MouseEvent, template: GeneratedTemplate) => {
    e.preventDefault();
    e.stopPropagation();
    setRunToDelete(template);
  };

  const handleConfirmDelete = () => {
    if (runToDelete && user) {
      deleteMutation.mutate({ userId: user.uid, runId: runToDelete.id });
    }
  };

  return (
    <AppShell>
      <OnboardingWalkthrough />
      <div className="space-y-8">
        {/* Profile Setup Banner */}
        {hasProfile === false && (
          <Card className="border-primary bg-primary/5">
            <CardHeader>
              <CardTitle>Complete Your Profile</CardTitle>
              <CardDescription>
                Set up your profile to get personalized outreach recommendations and better email templates.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => router.push("/settings")}>
                Set Up Profile →
              </Button>
            </CardContent>
          </Card>
        )}

        <PageHeader
          title="Dashboard"
          description="Overview of your outreach campaigns and drafts."
          actions={
            <Button asChild>
              <Link href="/new">+ New Run</Link>
            </Button>
          }
        />

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Runs</CardTitle>
              <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{templates.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Active campaigns</p>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Drafts</CardTitle>
              <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {templates.filter((t) => t.status === "draft").length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Awaiting review</p>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-primary/5 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sent</CardTitle>
              <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">
                {templates.filter((t) => t.status === "sent").length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Completed</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Runs */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-foreground">Recent Runs</h2>
            <Button asChild variant="ghost">
              <Link href="/runs">View All →</Link>
            </Button>
          </div>

          {/* Search Bar */}
          {templates.length > 0 && (
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <Input
                type="text"
                placeholder="Search runs…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 border-border focus:border-primary/50 focus:ring-primary/20 transition-all"
              />
            </div>
          )}

          {authLoading || isLoading ? (
            <Card className="border-border bg-card backdrop-blur-sm">
              <CardContent className="py-12 text-center">
                <div className="flex items-center justify-center gap-3 text-primary">
                  <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full"></div>
                  <p className="text-muted-foreground">Loading your runs...</p>
                </div>
              </CardContent>
            </Card>
          ) : !user ? (
            <Card className="border-border bg-card backdrop-blur-sm">
              <CardContent className="py-12 text-center text-destructive">
                Please sign in to view your runs.
              </CardContent>
            </Card>
          ) : isError ? (
            <Card className="border-destructive/20 bg-card backdrop-blur-sm">
              <CardContent className="py-12 text-center text-destructive">
                Failed to load runs. {error instanceof Error ? error.message : "Please try again."}
              </CardContent>
            </Card>
          ) : templates.length === 0 ? (
            <Card className="border-border bg-card backdrop-blur-sm">
              <CardContent className="py-16 text-center">
                <svg className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                <h3 className="text-lg font-semibold text-foreground mb-2">Get Started</h3>
                <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                  You haven't created any runs yet. Upload a resume to generate your first outreach email template.
                </p>
                <Button asChild>
                  <Link href="/new">Create Your First Run</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {filteredTemplates.length === 0 && searchQuery.trim() ? (
                <Card className="border-border bg-card backdrop-blur-sm">
                  <CardContent className="py-12 text-center">
                    <svg className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No matches found</h3>
                    <p className="text-muted-foreground">
                      Try a different search term
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredTemplates.slice(0, 6).map((template) => (
                <Card
                  key={template.id}
                  className="border-border bg-card backdrop-blur-sm hover:border-primary/30 transition-all group relative"
                >
                  <Link href={`/runs/${template.id}`} className="cursor-pointer block">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <CardTitle className="group-hover:text-primary transition-colors">
                            {template.runName || "Unnamed Run"}
                          </CardTitle>
                          <CardDescription className="mt-1">
                            {template.candidateName && `Candidate: ${template.candidateName}`}
                            {template.professorName && ` → ${template.professorName}`}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {getStatusBadge(template.status || "draft")}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => handleDeleteClick(e, template)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {template.subject && (
                        <p className="text-sm font-medium text-foreground line-clamp-1">
                          {template.subject}
                        </p>
                      )}
                      {template.professorTitle && (
                        <p className="text-xs text-muted-foreground">{template.professorTitle}</p>
                      )}
                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/50">
                        <span>
                          {new Date(template.timestamp).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1 text-primary group-hover:text-primary/80">
                          View Details
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </span>
                      </div>
                    </CardContent>
                  </Link>
                </Card>
              ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Quick Actions */}
        <Card className="border-border bg-card backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3">
              <Button asChild variant="outline" className="justify-start h-auto py-4">
                <Link href="/new">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">Create New Run</div>
                      <div className="text-xs text-muted-foreground">Upload resume & generate email</div>
                    </div>
                  </div>
                </Link>
              </Button>

              <Button asChild variant="outline" className="justify-start h-auto py-4">
                <Link href="/drafts">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">Review Drafts</div>
                      <div className="text-xs text-muted-foreground">Approve or edit emails</div>
                    </div>
                  </div>
                </Link>
              </Button>

              <Button asChild variant="outline" className="justify-start h-auto py-4">
                <Link href="/settings">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">Settings</div>
                      <div className="text-xs text-muted-foreground">Manage preferences</div>
                    </div>
                  </div>
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!runToDelete} onOpenChange={(open) => !open && setRunToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Run</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{runToDelete?.runName || "Unnamed Run"}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}

