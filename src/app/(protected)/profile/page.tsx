"use client";

import { ArrowLeft, Camera, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProfileForm } from "@/components/profile/profile-form";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

export default function ProfilePage() {
  const { user } = useFirebaseUser();
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-lg">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/discover")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="font-semibold">Edit Profile</h1>
              <p className="text-xs text-muted-foreground">Manage your research profile</p>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 py-6 pb-24">
        <ProfileForm />
      </main>

      {/* Mobile Bottom Padding */}
      <div className="h-20 sm:hidden" />

      {/* Bottom Navigation - Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border sm:hidden z-40">
        <div className="flex justify-around py-3">
          <Link href="/discover" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
            <div className="h-6 w-6 flex items-center justify-center">🔍</div>
            <span className="text-xs font-medium">Discover</span>
          </Link>
          <Link href="/messages" className="flex flex-col items-center gap-1 text-muted-foreground hover:text-foreground">
            <div className="h-6 w-6 flex items-center justify-center">💬</div>
            <span className="text-xs font-medium">Messages</span>
          </Link>
          <Link href="/profile" className="flex flex-col items-center gap-1 text-blue-600">
            <Avatar className="h-6 w-6">
              <AvatarFallback className="text-xs bg-blue-600 text-white">ME</AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium">Profile</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
