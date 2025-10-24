"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const defaultTemplate = `Hello {{recipient.name}},

My name is {{sender.name}} from {{program.name}}. I reviewed your work on {{candidate.expertise}} and believe it aligns with our focus on {{program.focus}}.

Would you be open to a short conversation about potential collaboration?

Best,
{{sender.name}}
{{sender.role}}`;

type TemplateEditorProps = {
  value?: string;
  onChange?: (template: string) => void;
};

export function TemplateEditor({ value = defaultTemplate, onChange }: TemplateEditorProps) {
  const [preview, setPreview] = useState(value);

  const handleInput = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = event.target.value;
    setPreview(next);
    onChange?.(next);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-2">
        <Textarea
          className="min-h-[300px]"
          value={preview}
          onChange={handleInput}
          spellCheck={false}
        />
        <Button type="button" variant="outline" onClick={() => setPreview(defaultTemplate)}>
          Reset to default
        </Button>
      </div>
      <div className={cn("rounded-md border bg-background p-4 text-sm leading-6 text-muted-foreground")}
        aria-live="polite"
      >
        {preview.replace(/{{(.*?)}}/g, (_, token) => `«${token.trim()}»`)}
      </div>
    </div>
  );
}
