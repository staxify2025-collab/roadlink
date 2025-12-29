
"use client";
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Camera, MapPin, AlertCircle, Loader2, BarChart, CheckCircle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { uploadPhoto } from '@/lib/upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { collection, addDoc, serverTimestamp, doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import Image from 'next/image';

interface Coordinates {
  latitude: number;
  longitude: number;
}

interface AnalysisOutput {
    suggested_paser_rating: string;
    distress_type: string;
}

const PatrolSession = () => {
  const [currentPosition, setCurrentPosition] = useState<Coordinates | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [projectName, setProjectName] = useState('');
  const [inspectorName, setInspectorName] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [newInspectionId, setNewInspectionId] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisOutput | null>(null);
  const [lastCapturedImage, setLastCapturedImage] = useState<string | null>(null);


  const { toast } = useToast();

  const watchIdRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Effect for Geolocation
  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setIsTracking(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const coords: Coordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setCurrentPosition(coords);
        setError(null);
      },
      (err) => {
        const message = "Geolocation permission denied. Please enable location services in your browser settings.";
        setError(message);
        toast({
          variant: "destructive",
          title: "Location Error",
          description: message,
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => {
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, [toast]);

  // Effect for Firestore Listener
  useEffect(() => {
    if (!newInspectionId) return;

    const unsubscribe = onSnapshot(doc(db, 'inspections', newInspectionId), (doc) => {
        const data = doc.data();
        if (data && data.output) {
            setAnalysisResult({
                suggested_paser_rating: data.output.suggested_paser_rating,
                distress_type: data.output.distress_type,
            });
            unsubscribe(); // Stop listening once we have the result
        }
    });

    return () => unsubscribe();
  }, [newInspectionId]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!projectName || !inspectorName) {
      setError("Project Name and Inspector Name must be filled out before capturing a defect.");
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please enter a Project and Inspector name.",
      });
      return;
    }
    
    setIsUploading(true);
    setError(null);
    setAnalysisResult(null); // Reset previous result
    setNewInspectionId(null);
    setLastCapturedImage(URL.createObjectURL(file));

    toast({ title: "Uploading Photo..." });

    try {
      // The 'uploadPhoto' function in lib/upload needs to be implemented
      // to upload the file to Firebase Storage and return the download URL.
      const { url: downloadURL } = await uploadPhoto(file, 'road_photos');
      toast({ title: "Upload Complete!", description: "Creating inspection record..." });

      const docRef = await addDoc(collection(db, 'inspections'), {
        image: downloadURL,
        project_name: projectName,
        inspector_name: inspectorName,
        location: currentPosition ? { lat: currentPosition.latitude, lng: currentPosition.longitude } : null,
        timestamp: serverTimestamp(),
        status: 'Analyzing...',
      });
      
      setNewInspectionId(docRef.id);

      toast({
        title: "Inspection Saved",
        description: `Record created. Now awaiting AI analysis for ID: ${docRef.id}.`,
      });

    } catch (err) {
      console.error("Error capturing defect:", err);
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(`Failed to save defect: ${errorMessage}`);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: `Failed to save defect: ${errorMessage}`,
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };
  
  const handleSnapDefect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const isCaptureDisabled = !isTracking || !currentPosition || !projectName || !inspectorName || isUploading;

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader>
        <CardTitle className="text-3xl font-bold flex items-center gap-3">
          <Camera className="h-8 w-8 text-primary" />
          Pavement Analysis
        </CardTitle>
        <CardDescription>
          Capture road defects with automatic location and AI analysis. Enter project details before you start.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="p-4 border rounded-lg bg-muted/30 flex justify-between items-center text-lg">
          <div className="flex items-center gap-2 font-mono">
            <MapPin className="h-6 w-6 text-primary" />
            <span className="font-semibold">Location:</span>
          </div>
          {isTracking && currentPosition ? (
            <span className="font-mono">{`${currentPosition.latitude.toFixed(5)}, ${currentPosition.longitude.toFixed(5)}`}</span>
          ) : (
            <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Acquiring...</span>
            </div>
          )}
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
                <Label htmlFor="projectName">Project Name</Label>
                <Input id="projectName" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g., County Road 12" />
            </div>
            <div className="space-y-1">
                <Label htmlFor="inspectorName">Inspector Name</Label>
                <Input id="inspectorName" value={inspectorName} onChange={(e) => setInspectorName(e.target.value)} placeholder="Your Name" />
            </div>
        </div>

        <input type="file" accept="image/*" capture="environment" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
        
        <Button 
            onClick={handleSnapDefect} 
            className="w-full h-32 text-3xl font-bold"
            disabled={isCaptureDisabled}
        >
          {isUploading ? (
            <Loader2 className="h-12 w-12 animate-spin" />
          ) : (
            <><Camera className="h-10 w-10 mr-4" /> Snap Defect</>
          )}
        </Button>
        <p className="text-xs text-center text-muted-foreground -mt-4">Project Name and Inspector Name must be filled to enable capture.</p>
        
        {/* --- Analysis Result Card --- */}
        {(isUploading || analysisResult || lastCapturedImage) && !error && (
            <Card className="bg-muted/30">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        {analysisResult ? <CheckCircle className="h-6 w-6 text-green-500" /> : <Loader2 className="h-6 w-6 animate-spin" />}
                         Analysis Result
                    </CardTitle>
                    <CardDescription>
                        {analysisResult ? `Analysis for inspection ID ${newInspectionId} is complete.` : `Awaiting AI analysis for new inspection...`}
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                   {lastCapturedImage && (
                        <div className="aspect-video bg-background rounded-lg flex items-center justify-center overflow-hidden">
                             <Image src={lastCapturedImage} alt="Captured defect" width={300} height={200} className="object-cover" />
                        </div>
                   )}
                    {analysisResult ? (
                        <div className="space-y-4">
                            <Alert>
                                <BarChart className="h-4 w-4" />
                                <AlertTitle>PASER Rating</AlertTitle>
                                <AlertDescription className="font-bold text-lg">{analysisResult.suggested_paser_rating}</AlertDescription>
                            </Alert>
                            <Alert>
                                <CheckCircle className="h-4 w-4" />
                                <AlertTitle>Distress Type</AlertTitle>
                                <AlertDescription className="font-bold text-lg">{analysisResult.distress_type}</AlertDescription>
                            </Alert>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center text-muted-foreground p-8 space-y-2">
                            <Loader2 className="h-8 w-8 animate-spin" />
                            <p>Processing...</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        )}


      </CardContent>
      <CardFooter>
        <p className="text-sm text-muted-foreground">Each defect snapped will be immediately uploaded and saved as a new inspection record.</p>
      </CardFooter>
    </Card>
  );
};

export default PatrolSession;
