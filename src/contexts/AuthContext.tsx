"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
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
import { getFirestore, doc, getDoc, collection, query, where, getDocs } from "firebase/firestore";

const db = getFirestore(app);

type AuthContextType = {
  user: User | null;
  tenantId: string | null;
  hasActiveSubscription: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  signup: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const auth = getAuth(app);

export const PUBLIC_ROUTES = new Set<string>(["/login", "/signup", "/reset-password"]);

// Specific email addresses that bypass subscription checks (internal Staxify & dev accounts)
const BYPASS_EMAILS = new Set<string>([
  "staxify2025@gmail.com",
]);

// Email domains that bypass subscription checks
const BYPASS_DOMAINS: { domain: string; tenantId: string }[] = [
  { domain: "@staxify.com", tenantId: "staxify" },
  { domain: "@houstoncounty.gov", tenantId: "houston-county" },
  { domain: "@houston-county.gov", tenantId: "houston-county" },
];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);

  // init persistence then subscribe
  useEffect(() => {
    let unsub = () => {};
    setPersistence(auth, browserLocalPersistence)
      .catch(() => {})
      .finally(() => {
        unsub = onAuthStateChanged(auth, async (u) => {
          if (u) {
            let currentTenantId: string | null = null;
            let isSubscribed = false;

            // --- Email bypass (domain or specific address) ---
            const email = (u.email ?? "").toLowerCase();
            if (BYPASS_EMAILS.has(email)) {
              currentTenantId = "staxify";
              isSubscribed = true;
            } else {
              const match = BYPASS_DOMAINS.find(({ domain }) => email.endsWith(domain));
              if (match) {
                currentTenantId = match.tenantId;
                isSubscribed = true;
              }
            }

            try {
              const userDocRef = doc(db, "users", u.uid);
              const userDocSnap = await getDoc(userDocRef);
              if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                const firestoreTenantId = userData.tenantId || null;
                if (firestoreTenantId) currentTenantId = firestoreTenantId;
                if (firestoreTenantId === "staxify" || firestoreTenantId === "houston-county") {
                  isSubscribed = true;
                }
              }

              if (!isSubscribed) {
                try {
                  const subsRef = collection(db, "customers", u.uid, "subscriptions");
                  const q = query(subsRef, where("status", "in", ["trialing", "active"]));
                  const querySnapshot = await getDocs(q);
                  if (!querySnapshot.empty) isSubscribed = true;
                } catch {
                  try {
                    const altSubsRef = collection(db, "users", u.uid, "subscriptions");
                    const altQ = query(altSubsRef, where("status", "in", ["trialing", "active"]));
                    const altSnapshot = await getDocs(altQ);
                    if (!altSnapshot.empty) isSubscribed = true;
                  } catch (altErr) {
                    console.error("Error fetching subscriptions", altErr);
                  }
                }
              }
            } catch (err) {
              console.error("Error fetching user profile", err);
            }

            setUser(u);
            setTenantId(currentTenantId);
            setHasActiveSubscription(isSubscribed);
          } else {
            setUser(null);
            setTenantId(null);
            setHasActiveSubscription(false);
          }
          setIsLoading(false);
        });
      });
    return () => unsub();
  }, []);

  const isAuthenticated = !!user;

  const login = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const signup = async (email: string, pass: string) => {
    await createUserWithEmailAndPassword(auth, email, pass);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const value = useMemo(
    () => ({ user, tenantId, hasActiveSubscription, isAuthenticated, isLoading, login, signup, logout }),
    [user, tenantId, hasActiveSubscription, isAuthenticated, isLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

/**
 * RouteGuard — drop this inside any layout that needs protection.
 * It fires a redirect ONCE per auth-state change, not on every render.
 */
export function RouteGuard({ children }: { children: ReactNode }) {
  const { isAuthenticated, hasActiveSubscription, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  // Track the last redirect we issued so we never fire it twice in a row
  const lastRedirect = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading || !pathname) return;

    const isPublic = PUBLIC_ROUTES.has(pathname);

    let target: string | null = null;
    if (!isAuthenticated && !isPublic) {
      target = "/login";
    } else if (isAuthenticated && isPublic) {
      target = "/";
    } else if (isAuthenticated && !hasActiveSubscription && pathname !== "/subscribe") {
      target = "/subscribe";
    }

    // Only push if we have a target AND we haven't already redirected there
    if (target && target !== lastRedirect.current && target !== pathname) {
      lastRedirect.current = target;
      router.push(target);
    } else if (!target) {
      // User is where they should be — reset the guard
      lastRedirect.current = null;
    }
  }, [isAuthenticated, hasActiveSubscription, isLoading, pathname, router]);

  return <>{children}</>;
}
