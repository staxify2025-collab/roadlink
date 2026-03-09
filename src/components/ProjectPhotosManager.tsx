
"use client";
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ImageIcon, Loader2, AlertTriangle, UploadCloud, Save, Trash2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useRouter } from 'next/navigation';
import { Progress } from './ui/progress';
import { uploadPhoto } from '@/lib/upload';
import { useAuth } from '@/contexts/AuthContext';
import { saveProjectPhotos, updateProjectPhotos } from '@/services/firestoreService';
import type { ProjectPhotosDocument, PhotoAttachment } from '@/types/forms';
import Image from 'next/image';

interface ProjectPhotosManagerProps {
  initialData?: ProjectPhotosDocument | null;
  formId?: string | null;
}

export default function ProjectPhotosManager({ initialData = null, formId: propFormId = null }: ProjectPhotosManagerProps) {
  const [projectName, setProjectName] = useState('');
  const [attachments, setAttachments] = useState<PhotoAttachment[]>([]);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  const [formId, setFormId] = useState<string | null>(propFormId);
  
  const [processingState, setProcessingState] = useState<"idle" | "uploading" | "saving">("idle");
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const router = useRouter();
  const { tenantId } = useAuth();
  
  useEffect(() => {
    if (initialData && propFormId) {
      setProjectName(initialData.projectName);
      setAttachments(initialData.attachments.map(att => ({ ...att, id: crypto.randomUUID(), fileUrl: att.storagePath })));
      setFormId(propFormId);
      setIsEditMode(true);
    }
  }, [initialData, propFormId]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setProcessingState("uploading");
    
    const newAttachments: PhotoAttachment[] = [];
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.type.startsWith('image/')) {
            newAttachments.push({
                id: crypto.randomUUID(),
                fileName: file.name,
                fileUrl: URL.createObjectURL(file),
                storagePath: '' // Will be filled after upload
            });
        }
    }
    
    // Show previews immediately
    setAttachments(prev => [...prev, ...newAttachments]);

    // Now upload and update storage paths
    try {
        for (let i = 0; i < newAttachments.length; i++) {
            const tempAttachment = newAttachments[i];
            const file = Array.from(files).find(f => f.name === tempAttachment.fileName);
            if(file) {
                 const { path } = await uploadPhoto(file, `project-photos/${projectName}`);
                 setAttachments(prev => prev.map(att => att.id === tempAttachment.id ? { ...att, storagePath: path } : att));
            }
            setUploadProgress(((i + 1) / files.length) * 100);
        }
        toast({ title: `${files.length} photo(s) ready`, description: "Click Save to finalize." });

    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        setError(`Upload failed: ${errorMessage}`);
    } finally {
        setProcessingState("idle");
        setUploadProgress(0);
        if(fileInputRef.current) fileInputRef.current.value = ''; // Reset file input
    }
  };

  const handleSave = async () => {
    if (!projectName) {
      setError("Project Name is required.");
      return;
    }
    if (attachments.some(att => !att.storagePath)) {
        setError("Some photos are not finished uploading. Please wait.");
        return;
    }

    setProcessingState("saving");
    setError(null);

    const attachmentsToSave = attachments.map(({ id, fileUrl, ...rest }) => rest);

    try {
        if (!tenantId) {
            throw new Error("No active tenant configuration found.");
        }
        if(formId) {
            await updateProjectPhotos(formId, { projectName, attachments: attachmentsToSave });
            toast({ title: "Photo Album Updated", description: "Your changes have been saved." });
        } else {
            const newId = await saveProjectPhotos({ projectName, attachments: attachmentsToSave }, tenantId);
            setFormId(newId);
            setIsEditMode(true);
            toast({ title: "Photo Album Created", description: "New album saved successfully." });
            router.replace(`/project-photos/edit/${newId}`);
        }
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        setError(`Failed to save: ${errorMessage}`);
    } finally {
        setProcessingState("idle");
    }
  }

  const handleRemoveAttachment = (id: string) => {
    // Note: This only removes from the UI. The file remains in storage until save.
    // A more robust solution would delete from storage on save, but this is simpler.
    setAttachments(prev => prev.filter(att => att.id !== id));
  };
  
  const isLoading = processingState !== 'idle';

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <ImageIcon className="h-7 w-7 text-primary" />
          {isEditMode ? "Manage Project Photos" : "New Project Photo Album"}
        </CardTitle>
        <CardDescription>
          Upload and organize all photos related to a project.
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
        <div className="space-y-2">
            <Label htmlFor="projectName">Project Name</Label>
            <Input id="projectName" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Enter project name..." required disabled={isLoading || isEditMode} />
            {isEditMode && <p className="text-xs text-muted-foreground">Project name cannot be changed after creation.</p>}
        </div>

        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Photos ({attachments.length})</CardTitle>
                 <Button onClick={() => fileInputRef.current?.click()} disabled={isLoading || !projectName}>
                    <UploadCloud className="mr-2 h-4 w-4" />
                    Add Photo(s)
                </Button>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} multiple />
            </CardHeader>
            <CardContent>
                {processingState === 'uploading' && (
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-center">Uploading {uploadProgress.toFixed(0)}%</p>
                        <Progress value={uploadProgress} />
                    </div>
                )}
                {attachments.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {attachments.map(att => (
                            <div key={att.id} className="relative group aspect-square">
                                <Image src={att.fileUrl} alt={att.fileName} layout="fill" className="object-cover rounded-md bg-muted" />
                                 <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Button variant="destructive" size="icon" onClick={() => handleRemoveAttachment(att.id)}>
                                        <Trash2 className="h-5 w-5" />
                                    </Button>
                                </div>
                                {!att.storagePath && (
                                     <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                        <Loader2 className="h-6 w-6 animate-spin text-white" />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground">No photos uploaded yet.</p>
                    </div>
                )}
            </CardContent>
        </Card>
      </CardContent>
      <CardFooter>
          <Button onClick={handleSave} className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {isEditMode ? 'Save Changes' : 'Save New Album'}
          </Button>
      </CardFooter>
    </Card>
  );
}
