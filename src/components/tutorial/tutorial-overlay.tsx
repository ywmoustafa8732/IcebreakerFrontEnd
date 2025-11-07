"use client";

import { ReactNode } from "react";

import { Button } from "@/components/ui/button";

type TutorialOverlayProps = {
  title: string;
  description: ReactNode;
  primaryLabel: string;
  onPrimary: () => void;
  disablePrimary?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  stepLabel?: string;
};

export function TutorialOverlay({
  title,
  description,
  primaryLabel,
  onPrimary,
  disablePrimary,
  secondaryLabel,
  onSecondary,
  stepLabel
}: TutorialOverlayProps) {
  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/70 px-4">
      <div className="max-w-lg w-full rounded-2xl border border-border bg-card/95 p-6 shadow-2xl backdrop-blur">
        {stepLabel ? (
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{stepLabel}</p>
        ) : null}
        <h2 className="text-2xl font-semibold text-foreground mb-3">{title}</h2>
        <div className="space-y-4 text-sm text-muted-foreground mb-6">
          {typeof description === "string" ? <p>{description}</p> : description}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3">
          {secondaryLabel && onSecondary ? (
            <Button variant="ghost" onClick={onSecondary} className="sm:order-first">
              {secondaryLabel}
            </Button>
          ) : null}
          <Button onClick={onPrimary} disabled={disablePrimary} className="sm:min-w-[160px]">
            {primaryLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}


