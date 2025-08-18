"use client";
import { useState, type ChangeEvent, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Camera, Trash2, Loader2, Save, Edit, AlertTriangle, UploadCloud, Smartphone } from 'lucide-react';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import type { MediaAttachment, DefectReportData, DefectReportDocument } from '@/types/forms';
import { saveDefectReport, updateDefectReport } from '@/services/firestoreService';
import { useRouter } from 'next/navigation';
import { uploadPhoto } from '@/lib/upload';
import { deleteObject, ref as storageRef } from 'firebase/storage';
import { storage } from '@/lib/firebase';

interface DefectReportSectionProps {
  initialData?: DefectReportDocument | null;
  formId?: string | null;
}

export default function DefectReportSection({ initialData = null, formId: propFormId = null }: DefectReportSectionProps) {
  const [title, setTitle] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [inspectorName, setInspectorName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [filesToUpload, setFilesToUpload] = useState<File[]>([]);
  
  const [formId, setFormId] = useState<string | null>(propFormId);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (initialData && propFormId) {
      setTitle(initialData.title);
      setReportDate(initialData.reportDate.split('T')[0]);
      setInspectorName(initialData.inspectorName);
      setProjectName(initialData.projectName || '');
      const mappedAttachments: MediaAttachment[] = initialData.attachments.map(att => ({
        ...att,
        id: crypto.randomUUID(),
        fileUrl: att.storagePath,
      }));
      setAttachments(mappedAttachments);
      setFormId(propFormId);
      setIsEditMode(true);
    }
  }, [initialData, propFormId]);
  
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        const selectedFiles = Array.from(e.target.files);
        setFilesToUpload(prev => [...prev, ...selectedFiles]);

        for (const file of selectedFiles) {
            const newAttachment: MediaAttachment = {
              id: crypto.randomUUID(),
              type: 'image',
              fileName: file.name,
              fileUrl: URL.createObjectURL(file), // For local preview
              notes: '',
              storagePath: '',
            };
            setAttachments(prev => [...prev, newAttachment]);
        }
    }
    if (fileInputRef.current) {
        fileInputRef.current.value = ''; // Reset file input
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

    // If it's an already uploaded file, delete from storage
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
    // Also remove from files to be uploaded if it hasn't been uploaded yet
    setFilesToUpload(prev => prev.filter(file => file.name !== attachmentToRemove.fileName));

    // If it was already on the server, we need to save the report to update the attachments list
    if (attachmentToRemove.storagePath) {
        const updatedAttachments = attachments
            .filter(att => att.id !== id)
            .map(({ id, fileUrl, ...rest }) => rest)
            .filter(att => att.storagePath);
            
        await handleSaveReport(updatedAttachments);
    }
  };

  const handleNoteChange = (id: string, value: string) => {
    setAttachments(prev => prev.map(att => att.id === id ? { ...att, notes: value } : att));
  };
  
  const handleSaveReport = async (existingAttachments?: Omit<MediaAttachment, 'id' | 'fileUrl'>[]) => {
    if (!title || !reportDate || !inspectorName || !projectName) {
      setError("Please fill in all required report details (Project Name, Title, Date, Inspector Name).");
      return;
    }
    
    setIsSaving(true);
    setError(null);
    
    let uploadedPhotos: Omit<MediaAttachment, 'id' | 'fileUrl'>[] = existingAttachments || attachments
        .filter(a => a.storagePath) // Keep already uploaded photos
        .map(({ id, fileUrl, ...rest }) => rest);

    try {
      // Upload new files
      for (const file of filesToUpload) {
          const { url, path } = await uploadPhoto(file, 'inspections');
          // Find the corresponding local attachment to get the notes
          const localAttachment = attachments.find(a => a.fileName === file.name && !a.storagePath);
          uploadedPhotos.push({ 
              type: 'image',
              fileName: file.name,
              storagePath: url, // Use the public URL as the storagePath to simplify display
              notes: localAttachment?.notes || '',
          });
      }
      
      const reportData: DefectReportData = {
        title,
        reportDate,
        inspectorName,
        projectName,
        attachments: uploadedPhotos,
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
      setFilesToUpload([]); // Clear the upload queue
    } catch (err) {
      console.error("Failed to save report:", err);
      toast({ variant: 'destructive', title: 'Save Failed', description: 'Could not save the report.' });
    } finally {
      setIsSaving(false);
    }
  };

  const isUploading = Object.values(uploadProgress).some(p => p > 0 && p < 100);

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Camera className="h-7 w-7 text-primary" />
          {isEditMode ? "Edit Defect Report" : "Create Defect Report"}
        </CardTitle>
        <CardDescription>
          {isEditMode ? `Editing report ID: ${formId}` : "Fill out details, attach photos, and save the report."}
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
                    Capture photos with your device camera or upload from your library. Notes can be added for each photo.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex gap-2">
                    <Button onClick={() => triggerFileInput(true)} variant="outline" className="flex-1" disabled={isSaving || isUploading}>
                        <Smartphone className="mr-2 h-4 w-4" /> Capture Photo
                    </Button>
                    <Button onClick={() => triggerFileInput(false)} variant="outline" className="flex-1" disabled={isSaving || isUploading}>
                        <UploadCloud className="mr-2 h-4 w-4" /> Upload Photo(s)
                    </Button>
                    <Input ref={fileInputRef} id="file-upload" type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />
                </div>
                
                <div className="space-y-4">
                    {attachments.map(att => (
                        <div key={att.id} className="border p-4 rounded-lg space-y-3">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center gap-3">
                                    <Image src={att.fileUrl} alt={att.fileName} width={96} height={96} className="w-24 h-24 object-cover rounded-md" />
                                    <span className="font-medium break-all">{att.fileName}</span>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveAttachment(att.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive"/>
                                </Button>
                            </div>
                            {uploadProgress[att.id] !== undefined && uploadProgress[att.id] >= 0 && uploadProgress[att.id] < 100 && (
                                <div className="flex items-center gap-2">
                                    <progress value={uploadProgress[att.id]} max="100" className="w-full [&::-webkit-progress-bar]:rounded-lg [&::-webkit-progress-value]:rounded-lg   [&::-webkit-progress-bar]:bg-slate-300 [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary" />
                                    <span className="text-sm">{Math.round(uploadProgress[att.id])}%</span>
                                </div>
                            )}
                             <div className="space-y-1">
                                <Label htmlFor={`notes-${att.id}`}>Notes for {att.fileName}</Label>
                                <Textarea id={`notes-${att.id}`} value={att.notes} onChange={(e) => handleNoteChange(att.id, e.target.value)} placeholder="Describe the defect, location, etc."/>
                             </div>
                        </div>
                    ))}
                    {attachments.length === 0 && <p className="text-sm text-center text-muted-foreground py-4">No photos attached yet.</p>}
                </div>
            </CardContent>
        </Card>
      </CardContent>
        <CardFooter>
            <Button onClick={() => handleSaveReport()} className="w-full" disabled={isSaving || isUploading}>
              {isSaving ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving Report...</>
              ) : (
                <><Save className="mr-2 h-4 w-4" /> Save Report & Photos</>
              )}
            </Button>
        </CardFooter>
    </Card>
  );
};
