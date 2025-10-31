"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

import { useFirebaseUser } from "@/providers/firebase-user-provider";

type OnboardingContextType = {
  hasCompletedOnboarding: boolean;
  completeOnboarding: () => void;
  startOnboarding: () => void;
  isOnboarding: boolean;
};

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const { user } = useFirebaseUser();
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(true);
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Wait for client-side mount to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    if (!user) {
      setHasCompletedOnboarding(true);
      setIsOnboarding(false);
      return;
    }

    // Check if user has completed onboarding
    const completed = localStorage.getItem(`onboarding-${user.uid}`);
    setHasCompletedOnboarding(completed === "true");
    
    // Auto-start onboarding for new users
    if (!completed || completed !== "true") {
      setIsOnboarding(true);
    }
  }, [user, mounted]);

  const completeOnboarding = () => {
    if (!user) return;
    localStorage.setItem(`onboarding-${user.uid}`, "true");
    setHasCompletedOnboarding(true);
    setIsOnboarding(false);
  };

  const startOnboarding = () => {
    setIsOnboarding(true);
  };

  return (
    <OnboardingContext.Provider
      value={{
        hasCompletedOnboarding,
        completeOnboarding,
        startOnboarding,
        isOnboarding
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error("useOnboarding must be used within an OnboardingProvider");
  }
  return context;
}

