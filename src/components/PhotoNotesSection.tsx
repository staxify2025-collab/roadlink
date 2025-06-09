"use client";
import { useState, type ChangeEvent } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Camera, FileText, UploadCloud } from 'lucide-react';
import Image from 'next/image';

interface UploadedFile {
  name: string;
  type: string;
  size: number;
  url: string; // For preview
}

const PhotoNotesSection = () => {
  const [notes, setNotes] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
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
          name: file.name,
          type: file.type,
          size: file.size,
          url: URL.createObjectURL(file),
        });
      });

      if(currentError) {
        setError(currentError);
      }
      setUploadedFiles(prev => [...prev, ...newFiles].slice(0, 10)); // Limit to 10 files
    }
  };

  const handleNotesChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setNotes(e.target.value);
  };

  const handleSave = () => {
    // In a real app, this would send data to a backend
    console.log('Saving photos and notes:', { uploadedFiles, notes });
    alert('Photos and notes saved (logged to console).');
  };

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
          <Camera className="h-6 w-6 text-primary" />
          Photos & Notes
        </CardTitle>
        <CardDescription>Upload photos of defects or project progress, and add relevant notes.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="space-y-2">
          <Label htmlFor="photo-upload">Upload Photos (Max 5MB per image, up to 10 images)</Label>
          <Input id="photo-upload" type="file" accept="image/*" multiple onChange={handleFileChange} />
        </div>

        {uploadedFiles.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-md font-medium">Uploaded Images:</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {uploadedFiles.map((file, index) => (
                <div key={index} className="relative aspect-square border rounded-md overflow-hidden shadow">
                  <Image src={file.url} alt={file.name} layout="fill" objectFit="cover" data-ai-hint="defect photo" />
                  <p className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1 truncate">{file.name}</p>
                </div>
              ))}
            </div>
          </div>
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
