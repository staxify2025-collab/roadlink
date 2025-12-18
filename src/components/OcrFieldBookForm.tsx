
"use client";
import { useState, useRef, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ScanLine, UploadCloud, Loader2, AlertTriangle, FileDown } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { uploadPhoto } from '@/lib/upload';
import Image from 'next/image';
import { readHandwrittenNotes, type OcrResult } from '@/ai/flows/read-handwritten-notes-flow';
import { useRouter } from 'next/navigation';
import { saveFieldBookEntry } from '@/services/firestoreService';

export default function OcrFieldBookForm() {
  const [projectName, setProjectName] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const router = useRouter();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const url = URL.createObjectURL(file);
      setImageUrl(url);
      setOcrResult(null); // Reset previous results
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleAnalyze = async () => {
    if (!imageFile) {
      setError("Please select an image file first.");
      return;
    }
    if (!projectName) {
      setError("Please enter a project name.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const { path: storagePath } = await uploadPhoto(imageFile, 'ocr-scans');
      toast({ title: "Image Uploaded", description: "Now analyzing with OCR..." });
      
      const result = await readHandwrittenNotes({ storagePath });
      setOcrResult(result);
      toast({ title: "Analysis Complete", description: "Review the extracted data below." });

      // Save the result as a new field book entry
      const fieldBookPayload = {
        projectName,
        rows: result.rows.map(row => ({...row, totalTons: ''})), // totalTons is not in the OCR schema
        entryType: 'standard' as const,
      };
      const newId = await saveFieldBookEntry(fieldBookPayload, "fieldBookEntries");
      toast({ 
        title: "Field Book Entry Created", 
        description: "A new entry has been saved from the scanned notes.",
        action: (
          <Button variant="outline" size="sm" onClick={() => router.push(`/field-book/edit/${newId}`)}>
            View & Edit
          </Button>
        )
      });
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

        <div 
          className="border-2 border-dashed border-muted-foreground rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
          onClick={triggerFileInput}
        >
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          {imageUrl ? (
            <Image src={imageUrl} alt="Uploaded field book" width={500} height={300} className="mx-auto rounded-md object-contain max-h-64" />
          ) : (
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <UploadCloud className="h-10 w-10" />
              <p className="font-semibold">Click to upload an image</p>
              <p className="text-xs">PNG, JPG, or WEBP</p>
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
        <Button onClick={handleAnalyze} className="w-full" disabled={isAnalyzing || !imageFile || !projectName}>
          {isAnalyzing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ScanLine className="mr-2 h-4 w-4" />}
          Analyze & Create Printable Form
        </Button>
      </CardFooter>
    </Card>
  );
}
