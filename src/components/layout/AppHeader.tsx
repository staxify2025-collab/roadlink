
"use client";
import Link from "next/link";
import { RoadwayIcon } from "@/components/icons/RoadwayIcon";
import { Button } from "@/components/ui/button";
import { Home, LogOut } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

export function AppHeader() {
  const pathname = usePathname();
  const { isAuthenticated, logout } = useAuth();
  const isHomePage = pathname === "/";
  const isLoginPage = pathname === "/login";


  if (isLoginPage || !isAuthenticated) { // Don't show header on login page or if not authenticated
     // Or return a minimal header if needed for login page, but current login has its own title.
    return null;
  }

  return (
    <header className="bg-card shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <RoadwayIcon className="h-8 w-8 text-primary group-hover:text-primary/80 transition-colors" />
          <h1 className="text-2xl font-bold text-foreground group-hover:text-foreground/80 transition-colors font-headline">
            RoadLink 2400
          </h1>
        </Link>
        <div className="flex items-center gap-2">
          {!isHomePage && (
            <Button asChild variant="outline" size="sm">
              <Link href="/">
                <Home className="mr-2 h-4 w-4" />
                Back to Home
              </Link>
            </Button>
          )}
          {isAuthenticated && (
            <Button onClick={logout} variant="outline" size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
