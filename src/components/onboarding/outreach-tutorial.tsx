"use client";

import { Upload, ClipboardList, MailCheck, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

type OutreachTutorialProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDismiss: () => void;
  onViewDrafts: () => void;
};

export function OutreachTutorial({ open, onOpenChange, onDismiss, onViewDrafts }: OutreachTutorialProps) {
  const steps = [
    {
      icon: Upload,
      title: "Upload & Personalize",
      description:
        "Drop in a resume or paste context, then tell IceBreaker who you want to contact. We’ll use it to tailor the outreach run."
    },
    {
      icon: ClipboardList,
      title: "Review Drafts",
      description:
        "Every generated email lands in Drafts. Edit tone, swap templates, or approve when it’s ready. Nothing sends until you say so."
    },
    {
      icon: MailCheck,
      title: "Connect Gmail & Send",
      description:
        "Once satisfied, hit Connect Gmail inside Drafts. We authenticate your mailbox so messages send directly from your account—no copy/paste required."
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl space-y-6">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl">How the Outreach Tool works</DialogTitle>
              <DialogDescription>
                A two-minute tour before you start building campaigns.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="grid gap-4">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="flex gap-4 rounded-lg border border-border/70 bg-muted/30 p-4"
              >
                <div className="mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold leading-tight text-foreground">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-4 text-sm text-primary/90">
          Drafts is also where you’ll find the <span className="font-medium">Connect Gmail</span> button. Once connected, approved emails send from your
          inbox with a single click, and we never send anything without your review.
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onViewDrafts}>
            Show me Drafts & Gmail setup
          </Button>
          <Button onClick={onDismiss}>
            Start building emails
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


