
"use client";
import type { ReactNode } from 'react';
import { AppHeader } from './AppHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated && pathname !== '/login') {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading || (!isAuthenticated && pathname !== '/login')) {
    return (
      <div className="flex flex-col min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">Loading application...</p>
      </div>
    );
  }
  
  // If authenticated or on the login page itself (though login page doesn't use AppLayout typically)
  // This check allows AppLayout to be potentially used by login if needed, without loop.
  // However, our login page has its own minimal layout.
  if (!isAuthenticated && pathname !== '/login') {
    // This case should ideally not be hit if the useEffect redirect works,
    // but it's a fallback or if routing is happening very fast.
    return null; // Or a loading/redirecting state
  }


  return (
    <div className="flex flex-col min-h-screen">
      <AppHeader />
      <main className="flex-grow container mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="py-4 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} RoadLink 2400. All rights reserved.
      </footer>
    </div>
  );
}
