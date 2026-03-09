"use client";
import React, { useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Camera, RefreshCw, Check, X, Image as ImageIcon } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface TicketScannerProps {
  onCapture: (blob: Blob) => void;
  onCancel: () => void;
}

export const TicketScanner: React.FC<TicketScannerProps> = ({ onCapture, onCancel }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }, 
        audio: false 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setStream(mediaStream);
      setIsCameraActive(true);
      setCapturedImage(null);
    } catch (err) {
      console.error("Error accessing camera:", err);
      toast({ 
        variant: "destructive", 
        title: "Camera Error", 
        description: "Could not access camera. Please ensure permissions are granted." 
      });
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  }, [stream]);

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setCapturedImage(dataUrl);
        stopCamera();
      }
    }
  };

  const handleRetake = () => {
    startCamera();
  };

  const handleConfirm = () => {
    if (capturedImage && canvasRef.current) {
      canvasRef.current.toBlob((blob) => {
        if (blob) {
          onCapture(blob);
        }
      }, 'image/jpeg', 0.8);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCapturedImage(event.target?.result as string);
        stopCamera();
      };
      reader.readAsDataURL(file);
      onCapture(file);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto p-4 border rounded-xl bg-card shadow-sm">
      <div className="relative w-full aspect-[3/4] bg-muted rounded-lg overflow-hidden flex items-center justify-center border-2 border-dashed border-muted-foreground/25">
        {!isCameraActive && !capturedImage && (
          <div className="flex flex-col items-center gap-4 text-center p-6">
            <Camera className="h-12 w-12 text-muted-foreground" />
            <div>
              <p className="font-medium">Delivery Ticket Scanner</p>
              <p className="text-xs text-muted-foreground mt-1">Capture a clear photo of the ticket for processing.</p>
            </div>
            <div className="flex flex-col gap-2 w-full mt-2">
              <Button onClick={startCamera} className="w-full">
                Open Camera
              </Button>
              <div className="relative">
                <Input 
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileUpload} 
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <Button variant="outline" className="w-full pointer-events-none">
                  <ImageIcon className="mr-2 h-4 w-4" /> Upload from Device
                </Button>
              </div>
            </div>
          </div>
        )}

        {isCameraActive && (
          <>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
            <Button 
              size="icon" 
              className="absolute bottom-6 left-1/2 -translate-x-1/2 h-16 w-16 rounded-full border-4 border-white shadow-xl"
              onClick={capturePhoto}
            >
              <div className="h-full w-full rounded-full bg-white/20 active:bg-white/40 border border-white/50" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-4 right-4 text-white hover:bg-black/20"
              onClick={stopCamera}
            >
              <X className="h-6 w-6" />
            </Button>
          </>
        )}

        {capturedImage && (
          <div className="relative w-full h-full">
            <img src={capturedImage} alt="Captured Ticket" className="w-full h-full object-contain" />
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4 px-4">
              <Button variant="secondary" onClick={handleRetake} className="flex-1 shadow-lg">
                <RefreshCw className="mr-2 h-4 w-4" /> Retake
              </Button>
              <Button variant="default" onClick={handleConfirm} className="flex-1 shadow-lg">
                <Check className="mr-2 h-4 w-4" /> Use Photo
              </Button>
            </div>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} className="hidden" />
      
      {!isCameraActive && !capturedImage && (
         <Button variant="ghost" onClick={onCancel} className="w-full">
            Cancel
         </Button>
      )}
    </div>
  );
};
