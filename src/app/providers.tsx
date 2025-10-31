"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";

import { FirebaseUserProvider } from "@/providers/firebase-user-provider";
import { OnboardingProvider } from "@/providers/onboarding-provider";
import { ThemeProvider } from "@/providers/theme-provider";

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false
      }
    }
  });

type ProvidersProps = {
  children: ReactNode;
};

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <ThemeProvider>
      <FirebaseUserProvider>
        <OnboardingProvider>
          <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </OnboardingProvider>
      </FirebaseUserProvider>
    </ThemeProvider>
  );
}