"use client";
import Link from "next/link";
import { RoadwayIcon } from "@/components/icons/RoadwayIcon";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";
import { usePathname } from "next/navigation";

export function AppHeader() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";

  return (
    <header className="bg-card shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <RoadwayIcon className="h-8 w-8 text-primary group-hover:text-primary/80 transition-colors" />
          <h1 className="text-2xl font-bold text-foreground group-hover:text-foreground/80 transition-colors font-headline">
            RoadLink 2400
          </h1>
        </Link>
        {!isHomePage && (
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>
        )}
      </div>
    </header>
  );
}
