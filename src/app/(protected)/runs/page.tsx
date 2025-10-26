"use client"

import Link from "next/link"

import { useQuery } from "@tanstack/react-query"

import { AppShell } from "@/components/core/app-shell"
import { PageHeader } from "@/components/core/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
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

export default function RunsPage() {
  const { user, loading: authLoading } = useFirebaseUser()
  
  const { data, isLoading, isError, error } = useQuery<TemplatesResponse>({
    queryKey: ["templates", user?.uid],
    queryFn: () => fetchTemplates(user!.uid),
    enabled: !!user,
    refetchInterval: 30_000
  })

  const templates = data?.templates ?? []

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

        <div className="grid gap-4 md:grid-cols-2">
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
            templates.map((template) => (
              <Card key={template.id}>
                <CardHeader>
                  <CardTitle>{template.runName || "Unnamed Run"}</CardTitle>
                  <CardDescription>
                    {template.candidateName && `Candidate: ${template.candidateName}`}
                    {template.professorName && ` → ${template.professorName}`}
                  </CardDescription>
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
            ))
          )}
        </div>
      </div>
    </AppShell>
  )
}
