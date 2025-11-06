"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function ProfilesRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the new discover page
    router.replace("/discover");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
    </div>
  );
}
