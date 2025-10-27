"use client";

import { ReactNode, useEffect } from "react";

import { useRouter } from "next/navigation";

import { useFirebaseUser } from "@/providers/firebase-user-provider";

import { NavBar } from "./nav-bar";
import { SideNav } from "./side-nav";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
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
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  // Don't render protected content if not authenticated
  if (!user) {
    return null; // Will redirect
  }

  return (
    <div className="flex min-h-screen flex-col bg-black">
      <NavBar />
      <div className="flex flex-1">
        <SideNav />
        <main className="flex-1 bg-gradient-to-br from-black via-gray-900/50 to-black p-6">{children}</main>
      </div>
    </div>
  );
}
