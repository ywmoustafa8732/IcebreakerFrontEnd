"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

type ProfileLayoutProps = {
  children: ReactNode;
};

export default function ProfileLayout({ children }: ProfileLayoutProps) {
  const router = useRouter();
  const { user, loading } = useFirebaseUser();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/sign-in");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // No AppShell - profile editor is part of social UI
  return <>{children}</>;
}

