"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "icebreaker_tutorial_step_v1";

export const TUTORIAL_STEPS = [
  "welcome",
  "profile",
  "discover",
  "messages",
  "posts",
  "completed"
] as const;

export type TutorialStep = (typeof TUTORIAL_STEPS)[number];

const DEFAULT_STEP: TutorialStep = "welcome";

function getNextStep(step: TutorialStep): TutorialStep {
  const index = TUTORIAL_STEPS.indexOf(step);
  if (index === -1) return DEFAULT_STEP;
  return TUTORIAL_STEPS[Math.min(index + 1, TUTORIAL_STEPS.length - 1)];
}

function readStoredStep(): TutorialStep {
  if (typeof window === "undefined") return DEFAULT_STEP;
  const stored = window.localStorage.getItem(STORAGE_KEY) as TutorialStep | null;
  return stored && TUTORIAL_STEPS.includes(stored) ? stored : DEFAULT_STEP;
}

export function useTutorial() {
  const [step, setStep] = useState<TutorialStep>(DEFAULT_STEP);

  const persistStep = useCallback((value: TutorialStep) => {
    setStep(value);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, value);
    }
  }, []);

  const goToStep = useCallback(
    (value: TutorialStep) => {
      persistStep(value);
    },
    [persistStep]
  );

  const skipTutorial = useCallback(() => {
    persistStep("completed");
  }, [persistStep]);

  const resetTutorial = useCallback(() => {
    persistStep(DEFAULT_STEP);
  }, [persistStep]);

  const completeStep = useCallback(
    (currentStep: TutorialStep) => {
      setStep((prev) => {
        if (prev !== currentStep) {
          return prev;
        }
        const next = getNextStep(prev);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(STORAGE_KEY, next);
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
    const initial = readStoredStep();
    setStep(initial);

    if (typeof window === "undefined") return;

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && event.newValue) {
        const newStep = event.newValue as TutorialStep;
        if (TUTORIAL_STEPS.includes(newStep)) {
          setStep(newStep);
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  return {
    step,
    isCompleted: step === "completed",
    goToStep,
    completeStep,
    skipTutorial,
    resetTutorial
  } as const;
}


