
"use client";
import { useState, type ChangeEvent, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Camera, FileText, UploadCloud, WandSparkles, Loader2, AlertTriangle } from 'lucide-react';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import type { AnalyzeDefectInput, AnalyzeDefectOutput } from '@/ai/flows/analyze-defect-flow'; // Ensure path is correct
import { analyzeDefect } from '@/ai/flows/analyze-defect-flow';

interface UploadedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string; // For preview
  fileObject: File; // To convert to data URI for AI
}

interface AiAnalysisResult extends AnalyzeDefectOutput {
  photoName: string;
}

const PhotoNotesSection = () => {
  const [notes, setNotes] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<AiAnalysisResult | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setAiResult(null);
    if (e.target.files) {
      const files = Array.from(e.target.files);
      const newFiles: UploadedFile[] = [];
      let currentError: string | null = null;

      files.forEach(file => {
        if (file.size > 5 * 1024 * 1024) { // 5MB limit
          currentError = `${file.name} is too large. Max file size is 5MB.`;
          return;
        }
        if (!file.type.startsWith('image/')) {
          currentError = `${file.name} is not a valid image type.`;
          return;
        }
        newFiles.push({
          id: crypto.randomUUID(),
          name: file.name,
          type: file.type,
          size: file.size,
          url: URL.createObjectURL(file),
          fileObject: file,
        });
      });

      if (currentError) {
        setError(currentError);
      }
      // Add new files, keeping existing ones, then slice to a limit of 10.
      setUploadedFiles(prev => [...prev, ...newFiles].slice(-10));
       // Clear the file input so the same file can be re-uploaded if needed after removal
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleNotesChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setNotes(e.target.value);
  };

  const handleSave = () => {
    console.log('Saving photos and notes:', { uploadedFiles, notes, aiResult });
    toast({
      title: "Saved",
      description: "Photos and notes saved (logged to console).",
    });
  };

  const convertFileToDataUri = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
      reader.readAsDataURL(file);
    });
  };

  const handleAnalyzeWithAi = async () => {
    if (uploadedFiles.length === 0) {
      toast({
        variant: "destructive",
        title: "No Photo Uploaded",
        description: "Please upload a photo before analyzing.",
      });
      return;
    }

    // Analyze the most recently uploaded photo
    const latestFile = uploadedFiles[uploadedFiles.length - 1];
    if (!latestFile) return;

    setIsAnalyzing(true);
    setAiResult(null);
    setError(null);

    try {
      const photoDataUri = await convertFileToDataUri(latestFile.fileObject);
      const input: AnalyzeDefectInput = { photoDataUri };
      const result = await analyzeDefect(input);
      setAiResult({ ...result, photoName: latestFile.name });
      toast({
        title: "AI Analysis Complete",
        description: `Analysis for ${latestFile.name} finished.`,
      });
    } catch (err) {
      console.error("AI Analysis Error:", err);
      let errorMessage = "An unknown error occurred during AI analysis.";
      if (err instanceof Error) {
        errorMessage = err.message;
      }
      setError(`Failed to analyze image: ${errorMessage}`);
      toast({
        variant: "destructive",
        title: "AI Analysis Failed",
        description: errorMessage,
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const addAiDescriptionToNotes = () => {
    if (aiResult && aiResult.description) {
      setNotes(prevNotes => `${prevNotes}${prevNotes ? '\n\n' : ''}AI Analysis for ${aiResult.photoName}:\n${aiResult.description}`);
      toast({
        title: "Description Added",
        description: "AI-generated description added to notes.",
      });
    }
  };

  useEffect(() => {
    // Clean up object URLs when component unmounts or files change
    return () => {
      uploadedFiles.forEach(file => URL.revokeObjectURL(file.url));
    };
  }, [uploadedFiles]);


  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Camera className="h-6 w-6 text-primary" />
          Photos & Notes
        </CardTitle>
        <CardDescription>Upload photos of defects or project progress, add notes, and optionally use AI to analyze images.</CardDescription>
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
          <Label htmlFor="photo-upload">Upload Photos (Max 5MB per image, up to 10 images)</Label>
          <Input id="photo-upload" type="file" accept="image/*" multiple onChange={handleFileChange} ref={fileInputRef} />
        </div>

        {uploadedFiles.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-md font-medium">Uploaded Images:</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {uploadedFiles.map((file) => (
                <div key={file.id} className="relative aspect-square border rounded-md overflow-hidden shadow">
                  <Image src={file.url} alt={file.name} layout="fill" objectFit="cover" data-ai-hint="defect photo" />
                  <p className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1 truncate" title={file.name}>{file.name}</p>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {uploadedFiles.length > 0 && (
            <Button onClick={handleAnalyzeWithAi} disabled={isAnalyzing} className="w-full">
                {isAnalyzing ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Analyzing...
                    </>
                ) : (
                    <>
                        <WandSparkles className="mr-2 h-4 w-4" />
                        Analyze Latest Photo with AI
                    </>
                )}
            </Button>
        )}

        {aiResult && (
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <WandSparkles className="h-5 w-5 text-primary" />
                AI Analysis Result for {aiResult.photoName}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {!aiResult.isRoadSurface && (
                 <Alert variant="default">
                    <AlertTriangle className="h-4 w-4"/>
                    <AlertTitle>Not a Road Surface</AlertTitle>
                    <AlertDescription>The AI determined this image may not be of a road surface. Description and defects might be inaccurate.</AlertDescription>
                </Alert>
              )}
              <div>
                <h4 className="font-semibold">Description:</h4>
                <p className="text-sm">{aiResult.description}</p>
              </div>
              {aiResult.potentialDefects && aiResult.potentialDefects.length > 0 && (
                <div>
                  <h4 className="font-semibold">Potential Defects:</h4>
                  <ul className="list-disc list-inside text-sm">
                    {aiResult.potentialDefects.map((defect, i) => (
                      <li key={i}>{defect}</li>
                    ))}
                  </ul>
                </div>
              )}
               <Button onClick={addAiDescriptionToNotes} variant="outline" size="sm">
                Add Description to Notes
              </Button>
            </CardContent>
          </Card>
        )}


        <div className="space-y-2">
          <Label htmlFor="notes" className="flex items-center gap-2">
            <FileText className="h-5 w-5" /> Notes
          </Label>
          <Textarea
            id="notes"
            value={notes}
            onChange={handleNotesChange}
            placeholder="Enter any notes, observations, or defect descriptions here..."
            rows={8}
            className="resize-y"
          />
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} className="w-full">
          <UploadCloud className="mr-2 h-4 w-4" />
          Save Photos & Notes
        </Button>
      </CardFooter>
    </Card>
  );
};

export default PhotoNotesSection;

    