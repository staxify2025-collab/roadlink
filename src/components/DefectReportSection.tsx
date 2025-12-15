
"use client";
import { useState, type ChangeEvent, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Camera, Trash2, Loader2, Save, Edit, AlertTriangle, UploadCloud, Smartphone, Wand2, Sparkles, Star } from 'lucide-react';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import type { MediaAttachment, DefectReportData, DefectReportDocument } from '@/types/forms';
import { saveDefectReport, updateDefectReport } from '@/services/firestoreService';
import { useRouter } from 'next/navigation';
import { uploadPhoto } from '@/lib/upload';
import { deleteObject, ref as storageRef } from 'firebase/storage';
import { storage } from '@/lib/firebase';
import { analyzeDefect, type AnalyzeDefectOutput } from '@/ai/flows/analyze-defect-flow';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

interface DefectReportSectionProps {
  initialData?: DefectReportDocument | null;
  formId?: string | null;
}

interface AiAnalysisState {
    isAnalyzing: boolean;
    analysis?: AnalyzeDefectOutput;
    error?: string;
}

interface MediaAttachmentWithAi extends MediaAttachment {
    aiState: AiAnalysisState;
}

const getSeverityColor = (severity?: 'Low' | 'Medium' | 'High' | 'None') => {
  switch (severity) {
    case 'High': return 'bg-red-500';
    case 'Medium': return 'bg-yellow-500';
    case 'Low': return 'bg-green-500';
    default: return 'bg-gray-400';
  }
};

export default function DefectReportSection({ initialData = null, formId: propFormId = null }: DefectReportSectionProps) {
  const [title, setTitle] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [inspectorName, setInspectorName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [attachments, setAttachments] = useState<MediaAttachmentWithAi[]>([]);
  
  const [formId, setFormId] = useState<string | null>(propFormId);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (initialData && propFormId) {
      setTitle(initialData.title);
      setReportDate(initialData.reportDate.split('T')[0]);
      setInspectorName(initialData.inspectorName);
      setProjectName(initialData.projectName || '');
      const mappedAttachments: MediaAttachmentWithAi[] = initialData.attachments.map(att => ({
        ...att,
        id: crypto.randomUUID(),
        fileUrl: att.storagePath,
        aiState: { isAnalyzing: false, analysis: att.analysis },
      }));
      setAttachments(mappedAttachments);
      setFormId(propFormId);
      setIsEditMode(true);
    }
  }, [initialData, propFormId]);
  
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        const selectedFiles = Array.from(e.target.files);
        
        for (const file of selectedFiles) {
            const fileUrl = URL.createObjectURL(file);
            const newAttachment: MediaAttachmentWithAi = {
              id: crypto.randomUUID(),
              type: 'image',
              fileName: file.name,
              fileUrl: fileUrl,
              notes: '',
              storagePath: '',
              aiState: { isAnalyzing: true }
            };
            setAttachments(prev => [...prev, newAttachment]);
            
            try {
                const { url, path } = await uploadPhoto(file, 'inspections');
                 setAttachments(prev => prev.map(att => att.id === newAttachment.id ? {...att, storagePath: url} : att));
                
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onloadend = async () => {
                    const base64data = reader.result as string;
                    try {
                        const analysisResult = await analyzeDefect({ photoDataUri: base64data });
                        setAttachments(prev => prev.map(att => att.id === newAttachment.id 
                            ? { ...att, notes: analysisResult.description, aiState: { isAnalyzing: false, analysis: analysisResult } } 
                            : att
                        ));
                    } catch (aiError) {
                        console.error("AI Analysis failed:", aiError);
                        setAttachments(prev => prev.map(att => att.id === newAttachment.id 
                            ? { ...att, aiState: { isAnalyzing: false, error: "AI analysis failed." } }
                            : att
                        ));
                    }
                }
            } catch (uploadError) {
                console.error("Upload failed:", uploadError);
                toast({ variant: 'destructive', title: 'Upload Failed', description: `Could not upload ${file.name}.` });
                setAttachments(prev => prev.filter(att => att.id !== newAttachment.id));
            }
        }
    }
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };
  
  const triggerFileInput = (capture: boolean = false) => {
    if (fileInputRef.current) {
        if (capture) {
            fileInputRef.current.setAttribute('capture', 'environment');
        } else {
            fileInputRef.current.removeAttribute('capture');
        }
        fileInputRef.current.click();
    }
  };

  const handleRemoveAttachment = async (id: string) => {
    const attachmentToRemove = attachments.find(att => att.id === id);
    if (!attachmentToRemove) return;

    if (attachmentToRemove.storagePath) {
        try {
            const fileRef = storageRef(storage, attachmentToRemove.storagePath);
            await deleteObject(fileRef);
        } catch (error: any) {
            if (error.code !== 'storage/object-not-found') {
                console.error("Error deleting file from storage:", error);
                toast({ variant: "destructive", title: "Deletion Failed", description: "Could not remove file from cloud storage." });
                return;
            }
        }
    }
    
    setAttachments(prev => prev.filter(att => att.id !== id));
    await handleSaveReport();
  };

  const handleNoteChange = (id: string, value: string) => {
    setAttachments(prev => prev.map(att => att.id === id ? { ...att, notes: value } : att));
  };
  
  const handleSaveReport = async () => {
    if (!title || !reportDate || !inspectorName || !projectName) {
      setError("Please fill in all required report details (Project Name, Title, Date, Inspector Name).");
      return;
    }
    
    setIsSaving(true);
    setError(null);
    
    const attachmentsForFirestore = attachments
        .filter(a => a.storagePath)
        .map(({ id, fileUrl, ...rest }) => ({
            ...rest,
            analysis: rest.aiState.analysis || null
        }));

    try {
      const reportData: DefectReportData = {
        title,
        reportDate,
        inspectorName,
        projectName,
        attachments: attachmentsForFirestore,
        createdAt: initialData?.createdAt || new Date(),
        updatedAt: new Date()
      };

      if (formId) {
        await updateDefectReport(formId, reportData);
        toast({ title: "Report Updated", description: "Your defect report has been successfully updated." });
      } else {
        const newId = await saveDefectReport(reportData);
        toast({ title: "Report Saved", description: "Your new defect report has been created." });
        router.push(`/reports/edit/${newId}`);
      }
    } catch (err) {
      console.error("Failed to save report:", err);
      toast({ variant: 'destructive', title: 'Save Failed', description: 'Could not save the report.' });
    } finally {
      setIsSaving(false);
    }
  };


  return (
    <Card className="w-full max-w-4xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Camera className="h-7 w-7 text-primary" />
          {isEditMode ? "Edit Defect Report" : "Create Defect Report"}
        </CardTitle>
        <CardDescription>
          {isEditMode ? `Editing report ID: ${formId}` : "Fill out details, attach photos with AI analysis, and save the report."}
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
                <Input id="projectName" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g., Main St. Repaving" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="title">Report Title</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Pothole on Main St." required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="inspectorName">Inspector Name</Label>
                <Input id="inspectorName" value={inspectorName} onChange={(e) => setInspectorName(e.target.value)} placeholder="Your Name" required />
            </div>
             <div className="space-y-2">
                <Label htmlFor="reportDate">Report Date</Label>
                <Input id="reportDate" type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} required />
            </div>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Photo Attachments</CardTitle>
                 <CardDescription>
                    Photos are automatically analyzed by AI to generate notes and suggest defect types.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex gap-2">
                    <Button onClick={() => triggerFileInput(true)} variant="outline" className="flex-1" disabled={isSaving}>
                        <Smartphone className="mr-2 h-4 w-4" /> Capture Photo
                    </Button>
                    <Button onClick={() => triggerFileInput(false)} variant="outline" className="flex-1" disabled={isSaving}>
                        <UploadCloud className="mr-2 h-4 w-4" /> Upload Photo(s)
                    </Button>
                    <Input ref={fileInputRef} id="file-upload" type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
                </div>
                
                <div className="space-y-4">
                    {attachments.map(att => (
                        <div key={att.id} className="border p-4 rounded-lg space-y-3 relative overflow-hidden">
                           {att.aiState.isAnalyzing && (
                             <div className="absolute inset-0 bg-background/80 flex flex-col items-center justify-center rounded-lg z-10">
                                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                                <p className="text-sm mt-2 text-muted-foreground">Analyzing image...</p>
                            </div>
                           )}
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <Image src={att.fileUrl} alt={att.fileName} width={96} height={96} className="w-24 h-24 object-cover rounded-md" />
                                    <span className="font-medium break-all">{att.fileName}</span>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveAttachment(att.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive"/>
                                </Button>
                            </div>

                            {att.aiState.analysis && (
                                <div className="space-y-3">
                                    <div className="grid grid-cols-3 gap-x-4 gap-y-2">
                                        <div className="space-y-1">
                                            <Label className="text-xs text-muted-foreground">Defect Type</Label>
                                            <Badge variant="secondary" className="text-sm">{att.aiState.analysis.defect_type}</Badge>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs text-muted-foreground">Severity</Label>
                                            <Badge className={`text-sm text-white ${getSeverityColor(att.aiState.analysis.severity)}`}>{att.aiState.analysis.severity}</Badge>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs text-muted-foreground">Condition Score</Label>
                                            <div className="flex items-center gap-2">
                                                <Progress value={att.aiState.analysis.overall_score} className="w-full h-3" />
                                                <span className="font-bold text-sm">{att.aiState.analysis.overall_score}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor={`notes-${att.id}`} className="flex items-center gap-2">
                                          <Sparkles className="h-4 w-4 text-primary" />
                                          AI Generated Notes
                                        </Label>
                                        <Textarea id={`notes-${att.id}`} value={att.notes} onChange={(e) => handleNoteChange(att.id, e.target.value)} placeholder="AI analysis will appear here."/>
                                    </div>
                                </div>
                            )}
                              {att.aiState.error && (
                                <Alert variant="destructive" className="text-xs">
                                    <AlertTriangle className="h-3 w-3" />
                                    <AlertDescription>
                                        {att.aiState.error}
                                    </AlertDescription>
                                </Alert>
                            )}
                        </div>
                    ))}
                    {attachments.length === 0 && <p className="text-sm text-center text-muted-foreground py-4">No photos attached yet.</p>}
                </div>
            </CardContent>
        </Card>
      </CardContent>
        <CardFooter>
            <Button onClick={handleSaveReport} className="w-full" disabled={isSaving}>
              {isSaving ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving Report...</>
              ) : (
                <><Save className="mr-2 h-4 w-4" /> Save Report</>
              )}
            </Button>
        </CardFooter>
    </Card>
  );
};
