"use client";
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Video, Loader2, Save, AlertTriangle, UploadCloud, Mic, XCircle, CheckCircle, BrainCircuit } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { Progress } from './ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import type { VideoReportDocument, VideoReportData } from '@/types/forms';
import { analyzeVideoReport } from '@/ai/flows/analyze-video-report-flow';
import { uploadPhoto } from '@/lib/upload';
import { saveVideoReport, updateVideoReport } from '@/services/firestoreService';

type RecordingState = "idle" | "recording" | "recorded" | "uploading" | "analyzing";

interface VideoReportFormProps {
  initialData?: VideoReportDocument | null;
  formId?: string | null;
}

export default function VideoReportForm({ initialData = null, formId: propFormId = null }: VideoReportFormProps) {
  const [projectName, setProjectName] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [inspectorName, setInspectorName] = useState('');
  const [formId, setFormId] = useState<string | null>(propFormId);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  
  const [recordingState, setRecordingState] = useState<RecordingState>("idle");
  const [videoBlob, setVideoBlob] = useState<Blob | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [time, setTime] = useState(0);

  const { toast } = useToast();
  const router = useRouter();
  const { tenantId } = useAuth();

  useEffect(() => {
    if (initialData && propFormId) {
      setProjectName(initialData.projectName);
      setReportDate(initialData.reportDate.split('T')[0]);
      setInspectorName(initialData.inspectorName);
      setVideoUrl(initialData.videoUrl);
      setFormId(propFormId);
      setIsEditMode(true);
      setRecordingState(initialData.videoUrl ? "recorded" : "idle");
    }
  }, [initialData, propFormId]);


  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.muted = true;
      }
      
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setVideoBlob(blob);
        const url = URL.createObjectURL(blob);
        setVideoUrl(url);
        setRecordingState("recorded");
        chunksRef.current = [];
        if (videoRef.current) {
            videoRef.current.srcObject = null;
            videoRef.current.muted = false;
        }
      };
      recorder.start();
      setRecordingState("recording");
      setTime(0);
      timerRef.current = setInterval(() => {
        setTime(prevTime => {
          const newTime = prevTime + 1;
          if (newTime >= 60) {
            stopRecording();
          }
          return newTime;
        });
      }, 1000);

    } catch (err) {
      console.error(err);
      setError("Could not access camera and microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recordingState === "recording") {
      mediaRecorderRef.current.stop();
      if(timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
      }
    }
  };

  const handleRetake = () => {
    setVideoBlob(null);
    setVideoUrl(null);
    setRecordingState("idle");
  };

  const handleUploadAndAnalyze = async () => {
    if (!projectName || !reportDate || !inspectorName) {
      setError("Project Name, Date, and Inspector Name must be filled out before uploading.");
      return;
    }

    if (!videoBlob) {
        setError("No video has been recorded to upload.");
        return;
    }
    
    setRecordingState("uploading");

    try {
        const { url: uploadedVideoUrl } = await uploadPhoto(videoBlob, 'videos', `video-report-${Date.now()}.webm`);
        setUploadProgress(100);
        setRecordingState("analyzing");
        toast({ title: "Video Uploaded", description: "Now starting AI analysis..." });
        
        const analysisResult = await analyzeVideoReport({ videoUrl: uploadedVideoUrl });
        toast({ title: "AI Analysis Complete", description: "Report has been generated." });

        const reportData: VideoReportData = {
            projectName,
            reportDate,
            inspectorName,
            videoUrl: uploadedVideoUrl,
            analysis: analysisResult,
        };

        if (formId) {
            await updateVideoReport(formId, reportData);
            toast({ title: "Report Updated", description: "Your video report has been updated." });
        } else {
            if (!tenantId) throw new Error("No active tenant configuration found.");
            const newId = await saveVideoReport(reportData, tenantId);
            toast({ title: "Report Saved", description: "New video report created." });
            router.push(`/video-report/edit/${newId}`);
        }
        setRecordingState("recorded"); // Or a new "analyzed" state
    } catch (err) {
        console.error(err);
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        setError(`An error occurred: ${errorMessage}`);
        setRecordingState("recorded");
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Video className="h-7 w-7 text-primary" />
          {isEditMode ? "Edit Video Report" : "Create Video Report"}
        </CardTitle>
        <CardDescription>
          Record a video with audio narration. The AI will generate a report based on your recording.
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
                <Label htmlFor="projectName">Project Name</Label>
                <Input id="projectName" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g., Bridge 42 Inspection" required />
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
                <CardTitle className="text-lg">Video Capture</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="bg-muted rounded-lg aspect-video flex items-center justify-center relative">
                    <video ref={videoRef} className="w-full h-full rounded-lg" autoPlay playsInline src={videoUrl || ''} controls={recordingState === 'recorded'} />
                     {recordingState === 'idle' && <p className="text-muted-foreground">Press Record to start</p>}
                     {recordingState === 'recording' && (
                        <div className="absolute bottom-2 right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                            REC {new Date(time * 1000).toISOString().substr(14, 5)} / 01:00
                        </div>
                    )}
                </div>
            </CardContent>
            <CardFooter className="flex flex-col sm:flex-row gap-2">
                {recordingState === 'idle' && (
                    <Button onClick={startRecording} className="w-full sm:w-auto flex-1">
                        <Mic className="mr-2 h-4 w-4" /> Record
                    </Button>
                )}
                {recordingState === 'recording' && (
                    <Button onClick={stopRecording} variant="destructive" className="w-full sm:w-auto flex-1">
                        <XCircle className="mr-2 h-4 w-4" /> Stop Recording
                    </Button>
                )}
                {recordingState === 'recorded' && !isEditMode && (
                    <>
                        <Button onClick={handleRetake} variant="outline" className="w-full sm:w-auto">
                            Retake
                        </Button>
                        <Button onClick={handleUploadAndAnalyze} className="w-full sm:w-auto flex-1">
                           <UploadCloud className="mr-2 h-4 w-4" /> Upload & Analyze
                        </Button>
                    </>
                )}
                 {isEditMode && initialData?.analysis && (
                     <div className="w-full space-y-4">
                        <h3 className="font-bold text-lg">AI Analysis Results</h3>
                        <div className="border rounded-lg p-4 space-y-3">
                           <div>
                            <Label className="text-muted-foreground">Transcription</Label>
                             <p className="whitespace-pre-wrap">{initialData.analysis.transcription}</p>
                           </div>
                           <div>
                            <Label className="text-muted-foreground">Visual Findings</Label>
                             <p className="whitespace-pre-wrap">{initialData.analysis.visual_findings}</p>
                           </div>
                           <div className="flex gap-4">
                             <div>
                                <Label className="text-muted-foreground">Severity</Label>
                                <p>{initialData.analysis.severity_rating}</p>
                             </div>
                              <div>
                                <Label className="text-muted-foreground">Recommended Action</Label>
                                <p>{initialData.analysis.recommended_action}</p>
                             </div>
                           </div>
                        </div>
                     </div>
                 )}
            </CardFooter>
        </Card>
        
        {(recordingState === 'uploading' || recordingState === 'analyzing') && (
            <div className="space-y-3 text-center">
                <div className="flex justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary"/>
                </div>
                {recordingState === 'uploading' && <p>Uploading video...</p>}
                {recordingState === 'analyzing' && <p>Analyzing video with AI...</p>}
                <Progress value={uploadProgress} className="w-full" />
            </div>
        )}

      </CardContent>
    </Card>
  );
}
