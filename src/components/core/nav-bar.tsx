"use client";

import { useEffect, useState } from "react";

import { signOut } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

export function NavBar() {
  const { user } = useFirebaseUser();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [profilePicUrl, setProfilePicUrl] = useState<string | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);

  // Load profile picture from Firestore
  useEffect(() => {
    if (!user) {
      setProfilePicUrl(null);
      setProfileName(null);
      return;
    }

    const loadProfilePic = async () => {
      try {
        const db = getFirebaseDb();
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setProfilePicUrl(data.profilePicUrl || null);
          setProfileName(data.name || null);
        }
      } catch (error) {
        console.error("Failed to load profile pic:", error);
      }
    };

    loadProfilePic();
  }, [user]);

  // Get user initials from display name or email
  const getInitials = () => {
    if (!user) return "IB";
    
    if (profileName) {
      const names = profileName.split(" ");
      if (names.length >= 2) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
      }
      return profileName.substring(0, 2).toUpperCase();
    }
    
    if (user.displayName) {
      const names = user.displayName.split(" ");
      if (names.length >= 2) {
        return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
      }
      return user.displayName.substring(0, 2).toUpperCase();
    }
    
    if (user.email) {
      return user.email.substring(0, 2).toUpperCase();
    }
    
    return "IB";
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      const auth = getFirebaseAuth();
      await signOut(auth);
      router.replace("/intro");
    } catch (error) {
      console.error("Sign-out failed:", error);
      setSigningOut(false);
    }
  };

  const initials = getInitials();
  const displayName = profileName || user?.displayName || user?.email || "My account";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur-lg">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/dashboard" className="text-lg font-semibold text-primary hover:text-primary/80 transition-colors">
          IceBreaker
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-primary/10">
              <Avatar className="h-9 w-9 ring-2 ring-primary/20">
                {profilePicUrl && <AvatarImage src={profilePicUrl} alt="Profile" />}
                <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              {displayName}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/profile">View Profile</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings">Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/drafts">Drafts</Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <button 
                type="button" 
                className="w-full text-left"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
