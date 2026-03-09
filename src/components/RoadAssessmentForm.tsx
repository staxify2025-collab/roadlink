
"use client";
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Video, Loader2, AlertTriangle, UploadCloud, Search, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { Progress } from './ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import type { RoadAssessmentData, RoadAssessmentDocument } from '@/types/forms';
import { analyzeRoadVideo, type AnalyzeRoadVideoOutput } from '@/ai/flows/analyze-road-video-flow';
import { uploadPhoto } from '@/lib/upload';
import { saveRoadAssessment, updateRoadAssessment } from '@/services/firestoreService';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';


type ProcessingState = "idle" | "uploading" | "analyzing" | "complete" | "error";

interface RoadAssessmentFormProps {
  initialData?: RoadAssessmentDocument | null;
  formId?: string | null;
}

export default function RoadAssessmentForm({ initialData = null, formId: propFormId = null }: RoadAssessmentFormProps) {
  const [projectName, setProjectName] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [inspectorName, setInspectorName] = useState('');
  const [formId, setFormId] = useState<string | null>(propFormId);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  
  const [processingState, setProcessingState] = useState<ProcessingState>("idle");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeRoadVideoOutput | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { toast } = useToast();
  const router = useRouter();
  const { tenantId } = useAuth();

  useEffect(() => {
    if (initialData && propFormId) {
      setProjectName(initialData.projectName);
      setReportDate(initialData.reportDate.split('T')[0]);
      setInspectorName(initialData.inspectorName);
      setVideoUrl(initialData.videoUrl);
      setAnalysisResult(initialData.analysis || null);
      setFormId(propFormId);
      setIsEditMode(true);
      setProcessingState(initialData.analysis ? "complete" : "idle");
    }
  }, [initialData, propFormId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        setVideoFile(file);
        setVideoUrl(URL.createObjectURL(file));
        setError(null);
        setAnalysisResult(null);
        setProcessingState('idle');
      } else {
        setError("Invalid file type. Please upload a video file (MP4, WEBM, etc.).");
        toast({ variant: 'destructive', title: 'Invalid File', description: 'Please select a video file.' });
      }
    }
  };

  const handleUploadAndAnalyze = async () => {
    if (!projectName || !reportDate || !inspectorName) {
      setError("Project Name, Date, and Inspector Name must be filled out.");
      return;
    }

    if (!videoFile) {
        setError("No video file selected.");
        return;
    }
    
    setProcessingState("uploading");
    setError(null);

    try {
        const { url: uploadedVideoUrl, path } = await uploadPhoto(videoFile, 'road-assessments');
        
        // Use a placeholder URL for the video element to show the local file during upload.
        // The `uploadedVideoUrl` is what gets sent to the AI and saved.
        setVideoUrl(URL.createObjectURL(videoFile)); 

        setUploadProgress(100);
        setProcessingState("analyzing");
        toast({ title: "Video Uploaded", description: "Now starting AI analysis. This may take several minutes..." });
        
        const result = await analyzeRoadVideo({ videoUrl: uploadedVideoUrl });
        setAnalysisResult(result);
        toast({ title: "AI Analysis Complete", description: "Road assessment report has been generated." });

        const reportData: RoadAssessmentData = {
            projectName,
            reportDate,
            inspectorName,
            videoUrl: uploadedVideoUrl,
            analysis: result,
        };

        if (formId) {
            await updateRoadAssessment(formId, reportData);
            toast({ title: "Assessment Updated", description: "Your road assessment has been updated." });
        } else {
            if (!tenantId) throw new Error("No active tenant configuration found.");
            const newId = await saveRoadAssessment(reportData, tenantId);
            setFormId(newId);
            setIsEditMode(true);
            toast({ title: "Assessment Saved", description: "New road assessment created." });
            router.replace(`/road-assessment/edit/${newId}`);
        }
        setProcessingState("complete");
    } catch (err) {
        console.error(err);
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        setError(`An error occurred: ${errorMessage}`);
        setProcessingState("error");
    }
  };
  
  const handleRemoveVideo = () => {
    setVideoFile(null);
    setVideoUrl(null);
    setAnalysisResult(null);
    setProcessingState('idle');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const isLoading = processingState === 'uploading' || processingState === 'analyzing';

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Search className="h-7 w-7 text-primary" />
          {isEditMode ? "Edit Road Condition Assessment" : "New Road Condition Assessment"}
        </CardTitle>
        <CardDescription>
          Upload a dashcam video to automatically detect pavement defects and assess road conditions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
            <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4"/>
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
                <Label htmlFor="projectName">Project Name / Road Name</Label>
                <Input id="projectName" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g., County Road 52" required />
            </div>
             <div className="space-y-2">
                <Label htmlFor="inspectorName">Inspector Name</Label>
                <Input id="inspectorName" value={inspectorName} onChange={(e) => setInspectorName(e.target.value)} placeholder="Your Name" required />
            </div>
             <div className="space-y-2 md:col-span-2">
                <Label htmlFor="reportDate">Report Date</Label>
                <Input id="reportDate" type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} required />
            </div>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Video Upload</CardTitle>
            </CardHeader>
            <CardContent>
                {videoUrl ? (
                    <div className="space-y-4">
                        <div className="bg-muted rounded-lg aspect-video flex items-center justify-center relative">
                            <video src={videoUrl} className="w-full h-full rounded-lg" controls />
                        </div>
                        <Button onClick={handleRemoveVideo} variant="destructive" size="sm" className="w-full" disabled={isLoading}>
                            <Trash2 className="mr-2 h-4 w-4" /> Remove Video
                        </Button>
                    </div>
                ) : (
                    <div 
                        className="border-2 border-dashed border-muted-foreground rounded-lg p-12 text-center cursor-pointer hover:border-primary transition-colors"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input ref={fileInputRef} type="file" accept="video/*" className="hidden" onChange={handleFileChange} />
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <UploadCloud className="h-12 w-12" />
                            <p className="font-semibold text-lg">Click to upload a video</p>
                            <p className="text-sm">MP4, WEBM, MOV, etc.</p>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
        
        {isLoading && (
            <div className="space-y-3 text-center p-4 border rounded-lg">
                <div className="flex justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary"/>
                </div>
                {processingState === 'uploading' && <p className="font-semibold">Uploading video...</p>}
                {processingState === 'analyzing' && <p className="font-semibold">Analyzing video with AI. This may take several minutes...</p>}
                {processingState === 'uploading' && <Progress value={uploadProgress} className="w-full" />}
            </div>
        )}

        {processingState === 'complete' && analysisResult && (
            <div className="space-y-4">
                <h3 className="font-bold text-xl text-center">Analysis Results</h3>
                <div className="border rounded-lg">
                   <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Distress Type</TableHead>
                                <TableHead>Severity</TableHead>
                                <TableHead className="text-right">Est. Sq. Footage</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {analysisResult.distresses.length > 0 ? (
                                analysisResult.distresses.map((distress, index) => (
                                    <TableRow key={index}>
                                        <TableCell className="font-medium">{distress.type}</TableCell>
                                        <TableCell>{distress.severity}</TableCell>
                                        <TableCell className="text-right">{distress.estimated_square_footage}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center text-muted-foreground">
                                        No distresses identified in the video.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>
        )}

      </CardContent>
      <CardFooter>
          <Button onClick={handleUploadAndAnalyze} className="w-full" disabled={isLoading || !videoFile}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              {processingState === 'analyzing' ? 'Analysis in Progress...' : 'Upload & Analyze Video'}
          </Button>
      </CardFooter>
    </Card>
  );
}
