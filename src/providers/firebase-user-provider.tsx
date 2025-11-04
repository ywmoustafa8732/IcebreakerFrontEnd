"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";

import { getFirebaseAuth } from "@/lib/firebase-client";

type FirebaseUserContextValue = {
  user: User | null;
  loading: boolean;
};

const FirebaseUserContext = createContext<FirebaseUserContextValue | undefined>(undefined);

type FirebaseUserProviderProps = {
  children: React.ReactNode;
};

export function FirebaseUserProvider({ children }: FirebaseUserProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false); // Start as false - don't block rendering

  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | null = null;

    const initAuth = () => {
      try {
        const auth = getFirebaseAuth();
        
        // Check if user is already available synchronously
        if (auth.currentUser) {
          if (mounted) {
            setUser(auth.currentUser);
            setLoading(false);
          }
        }

        // Set up listener - onAuthStateChanged fires immediately with current state
        unsubscribe = onAuthStateChanged(
          auth,
          (nextUser) => {
            if (mounted) {
              setUser(nextUser);
              setLoading(false);
            }
          },
          (error) => {
            console.error("[FirebaseUserProvider] Auth state error:", error);
            if (mounted) {
              setUser(null);
              setLoading(false);
            }
          }
        );
      } catch (error) {
        console.error("[FirebaseUserProvider] Failed to initialize auth:", error);
        // Don't throw - allow UI to render even if Firebase fails
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
      }
    };

    // Delay initialization slightly to avoid blocking initial render
    const timeoutId = setTimeout(initAuth, 0);

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  const value = useMemo(() => ({ user, loading }), [loading, user]);

  return <FirebaseUserContext.Provider value={value}>{children}</FirebaseUserContext.Provider>;
}

export function useFirebaseUser() {
  const context = useContext(FirebaseUserContext);

  if (!context) {
    throw new Error("useFirebaseUser must be used within a FirebaseUserProvider");
  }

  return context;
}

