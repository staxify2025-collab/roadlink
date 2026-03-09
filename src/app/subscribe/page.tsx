"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getFirestore, collection, addDoc, onSnapshot } from "firebase/firestore";
import { app } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Loader2, CreditCard } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

const db = getFirestore(app);

export default function SubscribePage() {
  const { user, hasActiveSubscription, logout } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const handleSubscribe = async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);

    try {
      // Create a checkout session document in the 'customers' collection (default for Stripe extension)
      // If your extension is configured to use 'users', change 'customers' to 'users' below:
      const checkoutSessionRef = collection(db, "customers", user.uid, "checkout_sessions");
      
      const docRef = await addDoc(checkoutSessionRef, {
        price: "price_1xxxxxxxxx", // TODO: REPLACE WITH YOUR ACTUAL STRIPE PRICE ID
        success_url: window.location.origin + "/dashboard",
        cancel_url: window.location.origin + "/subscribe",
      });

      // Listen for the Checkout Session to get the session URL
      onSnapshot(docRef, (snap) => {
        const data = snap.data();
        const url = data?.url;
        const stripeError = data?.error;

        if (stripeError) {
          setError(`An error occurred: ${stripeError.message}`);
          setIsLoading(false);
          toast({ variant: "destructive", title: "Checkout Error", description: stripeError.message });
        }

        if (url) {
          // Redirect to Stripe Checkout
          window.location.assign(url);
        }
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to start checkout process.";
      setError(errorMessage);
      setIsLoading(false);
      toast({ variant: "destructive", title: "Error", description: errorMessage });
    }
  };

  if (hasActiveSubscription) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-zinc-950 p-4">
        <Card className="w-full max-w-md shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl text-center text-green-600">Subscribed!</CardTitle>
            <CardDescription className="text-center">You already have an active subscription.</CardDescription>
          </CardHeader>
          <CardFooter>
            <Button className="w-full" onClick={() => window.location.href = "/dashboard"}>
              Go to Dashboard
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-zinc-950 p-4">
      <Card className="w-full max-w-md shadow-lg border-primary/20">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            <CreditCard className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-3xl font-bold tracking-tight">Upgrade to RoadLink</CardTitle>
          <CardDescription className="text-base">
            You need an active subscription to access the RoadLink application.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Checkout Failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <div className="bg-muted p-4 rounded-lg">
            <h3 className="font-semibold mb-2">Subscription Includes:</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex gap-2"><span className="text-green-500">✓</span> Full access to Field Book OCR</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Stripe Quantities and ALDOT BC-101 Forms</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Unlimited Project Data Storage</li>
              <li className="flex gap-2"><span className="text-green-500">✓</span> Daily Data Export to PDF</li>
            </ul>
          </div>

          <Alert className="bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-200 dark:border-blue-800">
            <AlertTitle className="text-sm font-semibold">Development Note</AlertTitle>
            <AlertDescription className="text-xs">
              Make sure you have replaced the `price: "price_1xxxxxxxxx"` in `src/app/subscribe/page.tsx` with a valid Stripe Price ID from your products dashboard.
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button 
            className="w-full text-lg h-12" 
            size="lg" 
            onClick={handleSubscribe} 
            disabled={isLoading}
          >
            {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
            {isLoading ? "Preparing Checkout..." : "Subscribe Now"}
          </Button>
          <Button variant="ghost" className="w-full" onClick={logout} disabled={isLoading}>
            Sign Out
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
