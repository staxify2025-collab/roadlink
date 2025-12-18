
"use client";
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Camera, MapPin, AlertCircle, Loader2, Save, UploadCloud } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { analyzeDefect, type AnalyzeDefectOutput } from '@/ai/flows/analyze-defect-flow';
import { saveDefectReport } from '@/services/firestoreService';
import type { DefectReportData, MediaAttachment } from '@/types/forms';
import { uploadPhoto } from '@/lib/upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';


interface Coordinates {
  latitude: number;
  longitude: number;
}

interface Defect {
  id: string;
  timestamp: number;
  coordinates: Coordinates | null;
  image: string; // Data URL for local preview
  file: File;
  analysis?: AnalyzeDefectOutput;
  isAnalyzing: boolean;
}

const PatrolSession = () => {
  const [route, setRoute] = useState<Coordinates[]>([]);
  const [defects, setDefects] = useState<Defect[]>([]);
  const [currentPosition, setCurrentPosition] = useState<Coordinates | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [projectName, setProjectName] = useState('');
  const [inspectorName, setInspectorName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const { toast } = useToast();
  const router = useRouter();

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
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setCurrentPosition(coords);
        setRoute((prevRoute) => [...prevRoute, coords]);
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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      const defectId = crypto.randomUUID();
      
      reader.onload = (e) => {
        const newDefect: Defect = {
          id: defectId,
          timestamp: Date.now(),
          coordinates: currentPosition,
          image: e.target?.result as string,
          file,
          isAnalyzing: true,
        };
        setDefects((prevDefects) => [newDefect, ...prevDefects]);
        
        analyzeDefectImage(defectId, file);
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };
  
  const analyzeDefectImage = async (defectId: string, file: File) => {
    try {
      const { path } = await uploadPhoto(file, 'patrol-defects-temp');
      const analysisResult = await analyzeDefect({ storagePath: path });
      setDefects(prev => prev.map(d => d.id === defectId ? { ...d, analysis: analysisResult, isAnalyzing: false } : d));
      toast({
        title: "AI Analysis Complete",
        description: `Identified: ${analysisResult.defect_type} (Severity: ${analysisResult.severity})`,
      });
    } catch (aiError) {
      console.error("AI Analysis failed:", aiError);
      setDefects(prev => prev.map(d => d.id === defectId ? { ...d, isAnalyzing: false } : d));
      toast({ variant: 'destructive', title: 'AI Analysis Failed' });
    }
  };

  const handleSnapDefect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleSaveSession = async () => {
    if (!projectName || !inspectorName) {
      setError("Project Name and Inspector Name are required to save.");
      return;
    }
    if (defects.length === 0) {
      toast({ title: "Nothing to Save", description: "No defects were captured in this session." });
      return;
    }
    
    setIsSaving(true);
    toast({ title: "Saving Session...", description: `Uploading ${defects.length} defect(s).` });
    
    try {
      const attachmentsForFirestore: Omit<MediaAttachment, 'id'|'fileUrl'>[] = [];
      
      for (const defect of defects) {
        const { url } = await uploadPhoto(defect.file, 'patrol-defects');
        attachmentsForFirestore.push({
          type: 'image',
          fileName: defect.file.name,
          storagePath: url,
          notes: defect.analysis?.description || 'Captured during patrol mode.',
          analysis: defect.analysis || undefined,
          location: defect.coordinates || undefined,
        });
      }

      const reportData: DefectReportData = {
        projectName,
        title: `Patrol Session - ${new Date(defects[defects.length - 1].timestamp).toLocaleString()}`,
        reportDate: new Date().toISOString(),
        inspectorName,
        attachments: attachmentsForFirestore,
      };

      const newId = await saveDefectReport(reportData);
      toast({
        title: "Session Saved!",
        description: `A new defect report (ID: ${newId}) has been created.`,
      });
      router.push(`/reports/edit/${newId}`);

    } catch (e) {
      console.error("Failed to save session:", e);
      toast({ variant: 'destructive', title: 'Save Failed', description: 'Could not save the patrol session.' });
    } finally {
      setIsSaving(false);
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
            disabled={!isTracking || !currentPosition || !projectName || !inspectorName}
        >
          <Camera className="h-10 w-10 mr-4" />
          Snap Defect
        </Button>
        <p className="text-xs text-center text-muted-foreground -mt-4">Project Name and Inspector Name must be filled to enable capture.</p>

        {defects.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">Session Defects ({defects.length})</h3>
            <div className="w-full space-y-3 max-h-60 overflow-y-auto border p-3 rounded-lg">
              {defects.map(defect => (
                <div key={defect.id} className="flex items-center gap-4 p-2 bg-background rounded-md relative">
                  {defect.isAnalyzing && (
                     <div className="absolute inset-0 bg-background/80 flex items-center justify-center rounded-md z-10">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                     </div>
                  )}
                  <Image src={defect.image} alt={`Defect ${defect.id}`} width={64} height={64} className="w-16 h-16 object-cover rounded" />
                  <div className="text-sm flex-grow">
                    <p className="font-semibold">{defect.analysis?.defect_type || 'Analyzing...'}</p>
                    <p className="text-muted-foreground">Severity: {defect.analysis?.severity || '...'}</p>
                    <p className="text-xs text-muted-foreground">
                      {defect.coordinates ? `${defect.coordinates.latitude.toFixed(4)}, ${defect.coordinates.longitude.toFixed(4)}` : 'No location'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={handleSaveSession} disabled={isSaving || defects.length === 0} className="w-full">
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
          Save Session as Report
        </Button>
      </CardFooter>
    </Card>
  );
};

export default PatrolSession;
