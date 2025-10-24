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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getFirebaseAuth();

    setLoading(true);
    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setLoading(false);
      },
      () => {
        setUser(null);
        setLoading(false);
      }
    );

    return () => unsubscribe();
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

