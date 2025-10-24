"use client"

import Link from "next/link"

import { useQuery } from "@tanstack/react-query"

import { AppShell } from "@/components/core/app-shell"
import { PageHeader } from "@/components/core/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import type { GeneratedTemplate } from "@/types/generated-template"

type TemplatesResponse = {
  templates: GeneratedTemplate[]
}

async function fetchTemplates(): Promise<TemplatesResponse> {
  const response = await fetch("/api/templates", { next: { revalidate: 0 } })

  if (!response.ok) {
    throw new Error("Failed to load templates")
  }

  return response.json()
}

export default function RunsPage() {
  const { data, isLoading, isError } = useQuery<TemplatesResponse>({
    queryKey: ["templates"],
    queryFn: fetchTemplates,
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
          {isLoading ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">Loading templates…</CardContent>
            </Card>
          ) : isError ? (
            <Card>
              <CardContent className="py-10 text-center text-destructive">Failed to load templates.</CardContent>
            </Card>
          ) : templates.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                Resume uploads will appear here once templates are generated.
              </CardContent>
            </Card>
          ) : (
            templates.map((template) => (
              <Card key={template.id}>
                <CardHeader>
                  <CardTitle>{template.subject}</CardTitle>
                  <CardDescription>{template.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p>
                    <span className="font-medium">User:</span> {template.userId}
                  </p>
                  <p>
                    <span className="font-medium">Generated:</span>{" "}
                    {new Date(template.timestamp).toLocaleString()}
                  </p>
                  <div className="whitespace-pre-wrap rounded-md border bg-background/50 p-3 text-xs text-foreground">
                    {template.body}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/new">Use this template</Link>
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
