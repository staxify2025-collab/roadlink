
"use client";
import { useState, useRef, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ScanLine, UploadCloud, Loader2, AlertTriangle, FileDown } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { uploadPhoto } from '@/lib/upload';
import Image from 'next/image';
import { readHandwrittenNotes, type OcrResult } from '@/ai/flows/read-handwritten-notes-flow';
import { useRouter } from 'next/navigation';
import { saveFieldBookEntry } from '@/services/firestoreService';

export default function OcrFieldBookForm() {
  const { tenantId } = useAuth();
  const [projectName, setProjectName] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const router = useRouter();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setImageFiles(prev => [...prev, ...files]);
      
      const newUrls = files.map(file => URL.createObjectURL(file));
      setImageUrls(prev => [...prev, ...newUrls]);
      
      setOcrResult(null); // Reset previous results
    }
    // reset input value so the same file could be selected again if needed
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
    setImageUrls(prev => {
      const newUrls = [...prev];
      URL.revokeObjectURL(newUrls[index]); // Free memory
      newUrls.splice(index, 1);
      return newUrls;
    });
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleAnalyze = async () => {
    if (imageFiles.length === 0) {
      setError("Please select at least one image file first.");
      return;
    }
    if (!projectName) {
      setError("Please enter a project name.");
      return;
    }

    if (!tenantId) {
      setError("You must be logged in with a valid tenant to perform OCR analysis.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      toast({ title: "Uploading Images", description: `Uploading ${imageFiles.length} images...` });
      
      const storagePaths: string[] = [];
      for (const file of imageFiles) {
          const { path } = await uploadPhoto(file, 'ocr-scans');
          storagePaths.push(path);
      }
      
      toast({ title: "Upload Complete", description: "Now analyzing with OCR..." });
      
      const result = await readHandwrittenNotes({ storagePaths });
      setOcrResult(result);
      toast({ title: "Analysis Complete", description: "Creating digital field book..." });

      // Save the result as a new field book entry
      const fieldBookPayload = {
        projectName,
        rows: result.rows.map(r => ({
          sta1: r.sta1 || "",
          sta2: r.sta2 || "",
          length: r.length || "",
          width: r.width || "",
          sy: r.sy || "",
          ticket: r.ticket || "",
          tons: r.tons || "",
          lbs: r.lbs || "",
          rate: r.rate || "",
          remarks: r.remarks || ""
        })),
        entryType: 'standard' as const,
      };
      const newId = await saveFieldBookEntry(fieldBookPayload, "fieldBookEntries", tenantId);
      toast({ 
        title: "Field Book Entry Created", 
        description: "A new entry has been saved from the scanned notes.",
        action: (
          <Button variant="outline" size="sm" onClick={() => router.push(`/field-book/edit/${newId}`)}>
            View & Edit
          </Button>
        )
      });
      // Redirect to the printable, read-only version
      router.push(`/field-book/${newId}/print`);


    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
      setError(`Analysis failed: ${errorMessage}`);
      toast({ variant: 'destructive', title: "Error", description: `Analysis failed: ${errorMessage}` });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <ScanLine className="h-7 w-7 text-primary" />
          OCR Field Book Scanner
        </CardTitle>
        <CardDescription>
          Upload a picture of your handwritten field book, and the AI will digitize it for you.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        <div className="space-y-2">
          <Label htmlFor="projectName">Project Name</Label>
          <Input 
            id="projectName" 
            value={projectName} 
            onChange={(e) => setProjectName(e.target.value)} 
            placeholder="Enter project name for the new entry" 
            required 
          />
        </div>

        <div className="space-y-4">
          <div 
            className="border-2 border-dashed border-muted-foreground rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent"
            onClick={triggerFileInput}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') triggerFileInput(); }}
            tabIndex={0}
            role="button"
            aria-label="Upload field book images"
          >
            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              multiple 
              className="hidden" 
              onChange={handleFileChange} 
            />
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <UploadCloud className="h-10 w-10" />
              <p className="font-semibold">Click to upload images</p>
              <p className="text-xs">Select one or more pages (PNG, JPG, WEBP). Order them progressively (e.g. Page 1 Left, Page 1 Right, Page 2 Left...).</p>
            </div>
          </div>

          {imageUrls.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-4">
              {imageUrls.map((url, idx) => (
                <div key={idx} className="relative group rounded-md overflow-hidden border">
                   <div className="absolute top-1 left-1 bg-black/60 text-white text-xs px-2 py-1 rounded-sm z-10 font-mono">
                     Pg {idx + 1}
                   </div>
                   <Image src={url} alt={`Uploaded field book page ${idx + 1}`} width={300} height={200} className="object-cover w-full h-32" />
                   <button 
                     type="button"
                     onClick={(e) => { e.stopPropagation(); removeImage(idx); }}
                     className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
                     aria-label={`Remove image ${idx + 1}`}
                   >
                     {/* Using a simple X icon instead of importing purely for brevity, could use a lucide icon */}
                     <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                   </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {isAnalyzing && (
          <div className="flex items-center justify-center gap-2 text-primary">
            <Loader2 className="h-6 w-6 animate-spin" />
            <p className="font-semibold">Analyzing document, please wait...</p>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={handleAnalyze} className="w-full" disabled={isAnalyzing || imageFiles.length === 0 || !projectName}>
          {isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ScanLine className="mr-2 h-4 w-4" />}
          Analyze & Create Printable Form
        </Button>
      </CardFooter>
    </Card>
  );
}
