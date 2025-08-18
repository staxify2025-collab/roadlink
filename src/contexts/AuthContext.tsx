"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { app } from "@/lib/firebase";

type AuthContextType = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  signup: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const auth = getAuth(app); // single app instance

const PUBLIC_ROUTES = new Set<string>(["/login", "/signup", "/reset-password"]);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // init persistence then subscribe
  useEffect(() => {
    let unsub = () => {};
    setPersistence(auth, browserLocalPersistence)
      .catch(() => {}) // ignore if blocked; default persistence will be used
      .finally(() => {
        unsub = onAuthStateChanged(auth, (u) => {
          setUser(u);
          setIsLoading(false);
        });
      });
    return () => unsub();
  }, []);

  const isAuthenticated = !!user;

  // route guard
  useEffect(() => {
    if (isLoading || !pathname) return;
    const isPublic = PUBLIC_ROUTES.has(pathname);
    if (!isAuthenticated && !isPublic) {
      router.push("/login");
      return;
    }
    if (isAuthenticated && isPublic) {
      router.push("/");
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  const login = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass);
    router.push("/");
  };

  const signup = async (email: string, pass: string) => {
    await createUserWithEmailAndPassword(auth, email, pass);
    router.push("/");
  };

  const logout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  const value = useMemo(
    () => ({ user, isAuthenticated, isLoading, login, signup, logout }),
    [user, isAuthenticated, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
