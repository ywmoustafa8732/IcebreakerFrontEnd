"use client"

import Link from "next/link"
import { useState } from "react"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { FolderOpen, Trash2, ChevronDown, ChevronRight } from "lucide-react"

import { AppShell } from "@/components/core/app-shell"
import { PageHeader } from "@/components/core/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast"
import type { GeneratedTemplate } from "@/types/generated-template"
import { useFirebaseUser } from "@/providers/firebase-user-provider"

type TemplatesResponse = {
  templates: GeneratedTemplate[]
}

async function fetchTemplates(userId: string): Promise<TemplatesResponse> {
  const response = await fetch(`/api/templates?userId=${userId}`, { 
    cache: 'no-store'
  })

  if (!response.ok) {
    const errorData = await response.json()
    console.error("Failed to fetch templates:", errorData)
    throw new Error(errorData.details || "Failed to load templates")
  }

  return response.json()
}

async function deleteRun(userId: string, runId: string): Promise<void> {
  const response = await fetch(`/api/templates?userId=${userId}&runId=${runId}`, {
    method: 'DELETE'
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.details || "Failed to delete run")
  }
}

export default function RunsPage() {
  const { user, loading: authLoading } = useFirebaseUser()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [runToDelete, setRunToDelete] = useState<GeneratedTemplate | null>(null)
  const [expandedCampaigns, setExpandedCampaigns] = useState<Set<string>>(new Set(["Uncategorized"]))
  
  const { data, isLoading, isError, error } = useQuery<TemplatesResponse>({
    queryKey: ["templates", user?.uid],
    queryFn: () => fetchTemplates(user!.uid),
    enabled: !!user,
    refetchInterval: 30_000
  })

  const deleteMutation = useMutation({
    mutationFn: ({ userId, runId }: { userId: string; runId: string }) => deleteRun(userId, runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates", user?.uid] })
      toast({
        title: "Run deleted",
        description: "The run has been removed from your dashboard."
      })
      setRunToDelete(null)
    },
    onError: (error) => {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Failed to delete run",
        variant: "destructive"
      })
    }
  })

  const handleDeleteClick = (template: GeneratedTemplate) => {
    setRunToDelete(template)
  }

  const handleConfirmDelete = () => {
    if (runToDelete && user) {
      deleteMutation.mutate({ userId: user.uid, runId: runToDelete.id })
    }
  }

  const toggleCampaign = (campaign: string) => {
    setExpandedCampaigns(prev => {
      const next = new Set(prev)
      if (next.has(campaign)) {
        next.delete(campaign)
      } else {
        next.add(campaign)
      }
      return next
    })
  }

  const templates = data?.templates ?? []
  
  // Group templates by campaign
  const campaignGroups = templates.reduce((acc, template) => {
    const campaign = template.campaign || "Uncategorized"
    if (!acc[campaign]) {
      acc[campaign] = []
    }
    acc[campaign].push(template)
    return acc
  }, {} as Record<string, GeneratedTemplate[]>)

  const campaigns = Object.keys(campaignGroups).sort((a, b) => {
    // "Uncategorized" always at the end
    if (a === "Uncategorized") return 1
    if (b === "Uncategorized") return -1
    return a.localeCompare(b)
  })

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Runs"
          description="Track outreach campaigns, approval status, and email throughput."
          actions={
            <Button asChild>
              <Link href="/new">New run</Link>
            </Button>
          }
        />

        <div className="space-y-4">
          {authLoading || isLoading ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">Loading your runs…</CardContent>
            </Card>
          ) : !user ? (
            <Card>
              <CardContent className="py-10 text-center text-destructive">
                Please sign in to view your runs.
              </CardContent>
            </Card>
          ) : isError ? (
            <Card>
              <CardContent className="py-10 text-center text-destructive">
                Failed to load runs. {error instanceof Error ? error.message : "Please try again."}
              </CardContent>
            </Card>
          ) : templates.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                No runs yet. Create your first run by uploading a resume!
              </CardContent>
            </Card>
          ) : (
            campaigns.map((campaign) => {
              const isExpanded = expandedCampaigns.has(campaign)
              const campaignTemplates = campaignGroups[campaign]
              
              return (
                <div key={campaign} className="space-y-3">
                  {/* Campaign Header */}
                  <button
                    onClick={() => toggleCampaign(campaign)}
                    className="w-full flex items-center gap-3 p-4 bg-muted/50 hover:bg-muted rounded-lg transition-colors group"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    )}
                    <FolderOpen className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-lg">{campaign}</span>
                    <span className="ml-auto text-sm text-muted-foreground">
                      {campaignTemplates.length} {campaignTemplates.length === 1 ? "run" : "runs"}
                    </span>
                  </button>

                  {/* Campaign Runs */}
                  {isExpanded && (
                    <div className="grid gap-4 md:grid-cols-2 pl-8">
                      {campaignTemplates.map((template) => (
                        <Card key={template.id} className="relative">
                          <CardHeader>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1">
                                <CardTitle>{template.runName || "Unnamed Run"}</CardTitle>
                                <CardDescription>
                                  {template.candidateName && `Candidate: ${template.candidateName}`}
                                  {template.professorName && ` → ${template.professorName}`}
                                </CardDescription>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteClick(template)
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-2 text-sm">
                            {template.subject && (
                              <p className="font-medium text-foreground">
                                {template.subject}
                              </p>
                            )}
                            {template.professorTitle && (
                              <p className="text-muted-foreground text-xs">
                                {template.professorTitle}
                              </p>
                            )}
                            {template.professorResearch && (
                              <p className="text-muted-foreground text-xs italic">
                                Research: {template.professorResearch}
                              </p>
                            )}
                            <p className="text-muted-foreground text-xs pt-2">
                              <span className="font-medium">Created:</span>{" "}
                              {new Date(template.timestamp).toLocaleString()}
                            </p>
                            <p className="text-muted-foreground text-xs">
                              <span className="font-medium">Status:</span>{" "}
                              <span className="capitalize">{template.status || "draft"}</span>
                            </p>
                          </CardContent>
                          <CardFooter className="gap-2">
                            <Button asChild variant="outline" size="sm">
                              <Link href={`/runs/${template.id}`}>View Details</Link>
                            </Button>
                            <Button asChild size="sm">
                              <Link href="/new">Create Similar</Link>
                            </Button>
                          </CardFooter>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )
            })
          )}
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
      </div>
    </AppShell>
  )
}
