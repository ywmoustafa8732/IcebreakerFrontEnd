"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

export default function ProfileRedirect() {
  const { user } = useFirebaseUser();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      // Redirect to view your own profile
      router.replace(`/profile/${user.uid}`);
    }
  }, [user, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
    </div>
  );
}
