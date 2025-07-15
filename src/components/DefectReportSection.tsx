
"use client";
import { useState, type ChangeEvent, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { FileVideo, Camera, UploadCloud, Video, Trash2, WandSparkles, Loader2, Save, Edit, AlertTriangle, X } from 'lucide-react';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import type { MediaAttachment, DefectReportData, DefectReportDocument } from '@/types/forms';
import { getDownloadURL, ref as storageRef, uploadBytesResumable, type UploadTaskSnapshot } from 'firebase/storage';
import { storage } from '@/lib/firebase';
import { saveDefectReport, updateDefectReport } from '@/services/firestoreService';
import { analyzeDefect, AnalyzeDefectInput } from '@/ai/flows/analyze-defect-flow';

const MAX_VIDEO_DURATION_MS = 60000; // 60 seconds

interface DefectReportSectionProps {
  initialData?: DefectReportDocument | null;
  formId?: string | null;
}

export default function DefectReportSection({ initialData = null, formId = null }: DefectReportSectionProps) {
  const [title, setTitle] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [inspectorName, setInspectorName] = useState('');
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  
  const [isRecording, setIsRecording] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const { toast } = useToast();

  useEffect(() => {
    if (initialData && formId) {
      setTitle(initialData.title);
      setReportDate(initialData.reportDate.split('T')[0]);
      setInspectorName(initialData.inspectorName);
      // Map Firestore data to client-side state
      const mappedAttachments: MediaAttachment[] = initialData.attachments.map(att => ({
        ...att,
        id: crypto.randomUUID(), // Assign new client-side ID
        fileUrl: att.storagePath, // Use storagePath for preview in edit mode
      }));
      setAttachments(mappedAttachments);
    }
  }, [initialData, formId]);

  const handleAiAnalyze = async (attachment: MediaAttachment) => {
    if (attachment.type !== 'image' || !attachment.fileUrl.startsWith('data:image')) return;
    setAnalyzingId(attachment.id);
    try {
      const input: AnalyzeDefectInput = { photoDataUri: attachment.fileUrl };
      const result = await analyzeDefect(input);
      
      if (!result.isRoadSurface) {
         toast({ variant: 'default', title: 'Analysis Complete', description: "The image does not appear to be a road surface."});
         handleNoteChange(attachment.id, result.description);
         return;
      }

      const notes = [
        `Description: ${result.description}`,
        `Potential Defects: ${result.potentialDefects.length > 0 ? result.potentialDefects.join(', ') : 'None identified.'}`
      ].join('\n\n');
      
      handleNoteChange(attachment.id, notes);
      toast({ title: 'AI Analysis Complete', description: 'Defect notes have been populated.' });

    } catch (err) {
      console.error("AI analysis failed:", err);
      toast({ variant: 'destructive', title: 'AI Analysis Failed', description: 'Could not analyze the image.' });
    } finally {
      setAnalyzingId(null);
    }
  };

  const fileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };
  
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      addFilesToAttachments(files);
      e.target.value = ''; // Reset input
    }
  };

  const addFilesToAttachments = async (files: File[]) => {
     for (const file of files) {
        if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
            toast({ variant: 'destructive', title: 'Invalid File Type', description: `${file.name} is not an image or video.` });
            continue;
        }

        const isImage = file.type.startsWith('image/');
        const fileUrl = isImage ? await fileToDataUri(file) : URL.createObjectURL(file);

        const newAttachment: MediaAttachment = {
          id: crypto.randomUUID(),
          type: isImage ? 'image' : 'video',
          fileName: file.name,
          fileUrl: fileUrl,
          notes: '',
          storagePath: '',
        };

        if (newAttachment.type === 'video') {
            try {
                newAttachment.thumbnailUrl = await generateVideoThumbnail(file);
            } catch (err) {
                console.error("Could not generate thumbnail for", file.name, err);
            }
        } else if (newAttachment.type === 'image') {
          // Immediately trigger AI analysis for newly uploaded images
          handleAiAnalyze(newAttachment);
        }

        setAttachments(prev => [...prev, newAttachment]);
        uploadFile(newAttachment.id, file);
     }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast({ variant: 'destructive', title: 'Not Supported', description: 'Video recording is not supported on your browser.'});
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true; // Mute preview to avoid feedback
        videoRef.current.play();
      }
      setIsRecording(true);
      
      mediaRecorderRef.current = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const fileName = `recording-${new Date().toISOString()}.webm`;
        addFilesToAttachments([new File([blob], fileName, { type: 'video/webm' })]);
        
        // Stop all tracks on the stream to turn off the camera
        stream.getTracks().forEach(track => track.stop());
        if(videoRef.current) videoRef.current.srcObject = null;
        setIsRecording(false);
      };
      mediaRecorderRef.current.start();
      
      // Stop recording after max duration
      recordingTimerRef.current = setTimeout(stopRecording, MAX_VIDEO_DURATION_MS);
      
    } catch (err) {
      toast({ variant: 'destructive', title: 'Camera Access Denied', description: 'Please enable camera permissions to record video.'});
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerRef.current) {
        clearTimeout(recordingTimerRef.current);
    }
  };

  const generateVideoThumbnail = (file: File, seekTo = 0.5): Promise<string> => {
      return new Promise((resolve, reject) => {
          const videoPlayer = document.createElement('video');
          videoPlayer.src = URL.createObjectURL(file);
          videoPlayer.load();
          videoPlayer.addEventListener('loadedmetadata', () => {
              videoPlayer.currentTime = seekTo;
          });
          videoPlayer.addEventListener('seeked', () => {
              const canvas = document.createElement('canvas');
              canvas.width = videoPlayer.videoWidth;
              canvas.height = videoPlayer.videoHeight;
              const ctx = canvas.getContext('2d');
              if (!ctx) return reject('Could not get canvas context');
              ctx.drawImage(videoPlayer, 0, 0, canvas.width, canvas.height);
              URL.revokeObjectURL(videoPlayer.src); // clean up
              resolve(canvas.toDataURL('image/jpeg', 0.75));
          });
          videoPlayer.addEventListener('error', (err) => {
              reject(err);
          });
      });
  };

  const uploadFile = (attachmentId: string, file: File) => {
    const filePath = `defect-reports/${formId || 'new'}/${new Date().getTime()}-${file.name}`;
    const sRef = storageRef(storage, filePath);
    const uploadTask = uploadBytesResumable(sRef, file);

    uploadTask.on('state_changed',
      (snapshot: UploadTaskSnapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(prev => ({ ...prev, [attachmentId]: progress }));
      },
      (error) => {
        console.error("Upload error:", error);
        toast({ variant: "destructive", title: "Upload Failed", description: `Failed to upload ${file.name}.` });
        setUploadProgress(prev => ({ ...prev, [attachmentId]: -1 })); // Indicate error
      },
      () => {
        getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
          setAttachments(prev => prev.map(att => 
            att.id === attachmentId ? { ...att, storagePath: downloadURL } : att
          ));
          setUploadProgress(prev => ({ ...prev, [attachmentId]: 100 })); // Indicate completion
        });
      }
    );
  };
  
  const handleRemoveAttachment = (id: string) => {
    const attachment = attachments.find(att => att.id === id);
    if(attachment) {
      URL.revokeObjectURL(attachment.fileUrl); // Clean up blob URL
    }
    setAttachments(prev => prev.filter(att => att.id !== id));
    setUploadProgress(prev => {
        const newProgress = {...prev};
        delete newProgress[id];
        return newProgress;
    });
    // Note: This does not delete the file from Firebase Storage if it already uploaded.
    // A production app would need a cleanup function for that.
  };

  const handleNoteChange = (id: string, value: string) => {
    setAttachments(prev => prev.map(att => att.id === id ? { ...att, notes: value } : att));
  };
  
  const handleSaveReport = async () => {
    if (!title || !reportDate || !inspectorName) {
      setError("Please fill in all required report details (Title, Date, Inspector Name).");
      return;
    }
    const allUploaded = attachments.every(att => uploadProgress[att.id] === 100 || (att.storagePath && att.storagePath.startsWith('https://')));
    if (!allUploaded) {
      setError("Some files are still uploading. Please wait for all uploads to complete before saving.");
      return;
    }
    
    setIsSaving(true);
    setError(null);
    
    // Prepare data for Firestore by removing client-side properties
    const attachmentsForFirestore = attachments.map(({ id, fileUrl, ...rest }) => rest);
    
    const reportData: DefectReportData = {
      title,
      reportDate,
      inspectorName,
      attachments: attachmentsForFirestore
    };

    try {
      if (formId) {
        await updateDefectReport(formId, reportData);
        toast({ title: "Report Updated", description: "Your defect report has been successfully updated." });
      } else {
        const newId = await saveDefectReport(reportData);
        toast({ title: "Report Saved", description: "Your new defect report has been saved." });
        // Optionally redirect or reset form here
      }
    } catch (err) {
      console.error("Failed to save report:", err);
      toast({ variant: 'destructive', title: 'Save Failed', description: 'Could not save the report to the database.' });
    } finally {
      setIsSaving(false);
    }
  };

  const isEditMode = !!(formId && initialData);

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <FileVideo className="h-7 w-7 text-primary" />
          {isEditMode ? "Edit Defect Report" : "Create Defect Report"}
        </CardTitle>
        <CardDescription>
          {isEditMode ? `Editing report ID: ${formId}` : "Record videos or upload photos of defects, add notes, and save the report."}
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
                <Label htmlFor="title">Report Title</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Pothole on Main St." required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="inspectorName">Inspector Name</Label>
                <Input id="inspectorName" value={inspectorName} onChange={(e) => setInspectorName(e.target.value)} placeholder="Your Name" required />
            </div>
        </div>
         <div className="space-y-2">
            <Label htmlFor="reportDate">Report Date</Label>
            <Input id="reportDate" type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} required />
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Media Attachments</CardTitle>
                 <CardDescription>Record video or upload files. Notes can be added for each attachment.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex gap-2">
                    <Button onClick={startRecording} disabled={isRecording} variant="outline" className="flex-1">
                        <Video className="mr-2 h-4 w-4" /> Record Video
                    </Button>
                    <Button asChild variant="outline" className="flex-1">
                        <label htmlFor="file-upload" className="cursor-pointer">
                            <Camera className="mr-2 h-4 w-4" /> Upload Files
                        </label>
                    </Button>
                    <Input id="file-upload" type="file" accept="image/*,video/*" multiple onChange={handleFileChange} className="hidden" />
                </div>
                
                {/* Video element is now always rendered but hidden unless recording */}
                <div className={!isRecording ? 'hidden' : ''}>
                    <div className="p-4 border-dashed border-red-500 border-2 rounded-lg">
                        <video ref={videoRef} className="w-full rounded-md" autoPlay playsInline muted playsInline />
                        <Button onClick={stopRecording} variant="destructive" className="w-full mt-2">
                            <X className="mr-2 h-4 w-4"/> Stop Recording
                        </Button>
                    </div>
                </div>

                <div className="space-y-4">
                    {attachments.map(att => (
                        <div key={att.id} className="border p-4 rounded-lg space-y-3">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                   {att.type === 'video' ? (
                                        att.thumbnailUrl ? 
                                        <Image src={att.thumbnailUrl} alt={`Thumbnail for ${att.fileName}`} width={96} height={96} className="w-24 h-24 object-cover rounded-md bg-black" />
                                        : <video src={att.fileUrl} className="w-24 h-24 object-cover rounded-md bg-black" />
                                    ) : (
                                        <Image src={att.fileUrl} alt={att.fileName} width={96} height={96} className="w-24 h-24 object-cover rounded-md" />
                                    )}
                                    <span className="font-medium break-all">{att.fileName}</span>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveAttachment(att.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive"/>
                                </Button>
                            </div>
                            {uploadProgress[att.id] !== undefined && uploadProgress[att.id] < 100 && (
                                <div className="flex items-center gap-2">
                                    <progress value={uploadProgress[att.id]} max="100" className="w-full [&::-webkit-progress-bar]:rounded-lg [&::-webkit-progress-value]:rounded-lg   [&::-webkit-progress-bar]:bg-slate-300 [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary" />
                                    <span className="text-sm">{Math.round(uploadProgress[att.id])}%</span>
                                </div>
                            )}
                             <div className="space-y-1">
                                <Label htmlFor={`notes-${att.id}`}>Notes for {att.fileName}</Label>
                                <Textarea id={`notes-${att.id}`} value={att.notes} onChange={(e) => handleNoteChange(att.id, e.target.value)} placeholder="Describe the defect, location, etc."/>
                             </div>
                              {att.type === 'image' && att.fileUrl.startsWith('data:image') && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleAiAnalyze(att)}
                                  disabled={analyzingId === att.id}
                                  className="mt-2"
                                >
                                  {analyzingId === att.id ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  ) : (
                                    <WandSparkles className="mr-2 h-4 w-4" />
                                  )}
                                  Analyze with AI
                                </Button>
                            )}
                        </div>
                    ))}
                    {attachments.length === 0 && !isRecording && <p className="text-sm text-center text-muted-foreground py-4">No media attached yet.</p>}
                </div>
            </CardContent>
        </Card>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSaveReport} className="w-full" disabled={isSaving || Object.values(uploadProgress).some(p => p > 0 && p < 100)}>
          {isSaving ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
          ) : isEditMode ? (
            <><Edit className="mr-2 h-4 w-4" /> Update Report</>
          ) : (
            <><Save className="mr-2 h-4 w-4" /> Save Report</>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
};

