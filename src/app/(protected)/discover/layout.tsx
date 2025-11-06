"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

type DiscoverLayoutProps = {
  children: ReactNode;
};

export default function DiscoverLayout({ children }: DiscoverLayoutProps) {
  const router = useRouter();
  const { user, loading } = useFirebaseUser();

  // Redirect to sign-in if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.replace("/sign-in");
    }
  }, [user, loading, router]);

  // Show loading state while checking auth
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  // Don't render if not authenticated
  if (!user) {
    return null;
  }

  // No AppShell - discovery has its own UI
  return <>{children}</>;
}

