"use client";

import { useState } from "react";

import { signOut } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { getFirebaseAuth } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

export function NavBar() {
  const { user } = useFirebaseUser();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  // Get user initials from display name or email
  const getInitials = () => {
    if (!user) return "IB";
    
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

  return (
    <header className="sticky top-0 z-40 border-b border-primary/20 bg-black/80 backdrop-blur-lg">
      <div className="container flex h-16 items-center justify-between">
        <Link href="/intro" className="text-lg font-semibold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent hover:from-purple-400 hover:to-yellow-400 transition-all">
          IceBreaker
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full hover:bg-primary/10">
              <Avatar className="h-9 w-9 ring-2 ring-primary/50">
                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              {user?.displayName || user?.email || "My account"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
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
