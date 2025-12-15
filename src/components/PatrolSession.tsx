"use client";
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Camera, MapPin, AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';

interface Coordinates {
  lat: number;
  lng: number;
}

interface Defect {
  id: string;
  timestamp: number;
  coordinates: Coordinates | null;
  image: string; // Using data URL for local display
}

const PatrolSession = () => {
  const [route, setRoute] = useState<Coordinates[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [currentPosition, setCurrentPosition] = useState<Coordinates | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const watchIdRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setIsTracking(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const coords: Coordinates = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setCurrentPosition(coords);
        setRoute((prevRoute) => [...prevRoute, coords]);
        setError(null); // Clear previous errors on successful watch
      },
      (err) => {
        let message = '';
        switch (err.code) {
          case err.PERMISSION_DENIED:
            message = "Geolocation permission denied. Please enable location services.";
            break;
          case err.POSITION_UNAVAILABLE:
            message = "Location information is unavailable.";
            break;
          case err.TIMEOUT:
            message = "The request to get user location timed out.";
            break;
          default:
            message = "An unknown error occurred with geolocation.";
            break;
        }
        setError(message);
        toast({
          variant: "destructive",
          title: "Location Error",
          description: message,
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
        distanceFilter: 5 // meters
      }
    );

    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        setIsTracking(false);
      }
    };
  }, [toast]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const newDefect: Defect = {
          id: crypto.randomUUID(),
          timestamp: Date.now(),
          coordinates: currentPosition,
          image: e.target?.result as string,
        };
        setDefects((prevDefects) => [newDefect, ...prevDefects]);
        toast({
          title: "Defect Captured",
          description: `Photo added with location: ${currentPosition ? `${currentPosition.lat.toFixed(5)}, ${currentPosition.lng.toFixed(5)}` : 'N/A'}`
        });
      };
      reader.readAsDataURL(file);
    }
     // Reset file input to allow capturing the same file again if needed
    if(fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const handleSnapDefect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader>
        <CardTitle className="text-3xl font-bold flex items-center gap-3">
          <Camera className="h-8 w-8 text-primary" />
          Patrol Mode
        </CardTitle>
        <CardDescription>
          A simplified interface for capturing road defects while driving. Your location is tracked automatically.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Location Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="p-4 border rounded-lg bg-muted/30 flex justify-between items-center text-lg">
          <div className="flex items-center gap-2 font-mono">
            <MapPin className="h-6 w-6 text-primary" />
            <span className="font-semibold">Current Location:</span>
          </div>
          {isTracking && currentPosition ? (
            <span className="font-mono">{`${currentPosition.lat.toFixed(5)}, ${currentPosition.lng.toFixed(5)}`}</span>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Acquiring...</span>
            </div>
          )}
        </div>

        <input
          type="file"
          accept="image/*"
          capture="environment"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
        />
        
        <Button 
            onClick={handleSnapDefect} 
            className="w-full h-32 text-3xl font-bold"
            disabled={!isTracking || !currentPosition}
        >
          <Camera className="h-10 w-10 mr-4" />
          Snap Defect
        </Button>
      </CardContent>
      <CardFooter className="flex flex-col items-start gap-4">
        <h3 className="text-xl font-semibold">Session Summary</h3>
        <p className="text-muted-foreground">Defects Captured: <span className="font-bold text-foreground">{defects.length}</span></p>

        {defects.length > 0 && (
            <div className="w-full space-y-3 max-h-60 overflow-y-auto border p-3 rounded-lg">
                {defects.map(defect => (
                    <div key={defect.id} className="flex items-center gap-4 p-2 bg-background rounded-md">
                        <Image src={defect.image} alt={`Defect ${defect.id}`} width={64} height={64} className="w-16 h-16 object-cover rounded" />
                        <div className="text-sm">
                            <p><strong>Time:</strong> {new Date(defect.timestamp).toLocaleTimeString()}</p>
                            <p className="text-muted-foreground">
                                <strong>Coords:</strong> {defect.coordinates ? `${defect.coordinates.lat.toFixed(4)}, ${defect.coordinates.lng.toFixed(4)}` : 'N/A'}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </CardFooter>
    </Card>
  );
};

export default PatrolSession;
