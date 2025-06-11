
"use client";
import { useState, type FormEvent } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from '@/contexts/AuthContext';
import { LogIn } from 'lucide-react';
import { RoadwayIcon } from '@/components/icons/RoadwayIcon';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuth();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    // In a real app, you'd validate credentials here
    console.log('Attempting login with:', { email }); // Password is not logged for security
    login('/'); // Redirect to home page after mock login
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <div className="absolute top-8 left-8">
            <Link href="/" className="flex items-center gap-2 group">
              <RoadwayIcon className="h-8 w-8 text-primary group-hover:text-primary/80 transition-colors" />
              <h1 className="text-2xl font-bold text-foreground group-hover:text-foreground/80 transition-colors font-headline">
                RoadLink 2400
              </h1>
            </Link>
        </div>
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl flex items-center justify-center gap-2">
             <LogIn className="h-6 w-6 text-primary" /> RoadLink 2400
          </CardTitle>
          <CardDescription>Enter your credentials to access the application.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="user@example.com" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password" 
                type="password" 
                placeholder="********" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full">
              <LogIn className="mr-2 h-4 w-4" /> Sign In
            </Button>
          </CardFooter>
        </form>
      </Card>
      <p className="mt-8 text-xs text-center text-muted-foreground">
        This is a mock login for demonstration purposes. <br/> No actual authentication is performed.
         © {new Date().getFullYear()} RoadLink 2400.
      </p>
    </div>
  );
}
