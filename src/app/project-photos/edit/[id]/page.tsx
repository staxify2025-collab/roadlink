
"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import ProjectPhotosManager from '@/components/ProjectPhotosManager';
import { getProjectPhotosById } from '@/services/firestoreService';
import type { ProjectPhotosDocument } from '@/types/forms';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function EditProjectPhotosPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [initialData, setInitialData] = useState<ProjectPhotosDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (id) {
      const fetchReportData = async () => {
        setLoading(true);
        setError(null);
        try {
          const data = await getProjectPhotosById(id);
          if (data) {
            setInitialData(data);
          } else {
            // It's possible to land here if a project exists but has no photos yet.
            // We should allow creating one.
            setError('Photo album not found. You can create one by uploading photos.');
            // A better UX might pre-fill the project name and allow creation.
            // For now, we show an info message.
            toast({ variant: 'default', title: 'New Album', description: 'No photo album found for this project. Upload photos to create one.' });
          }
        } catch (err) {
          console.error("Error fetching Project Photos data:", err);
          setError('Failed to load photo album data.');
          toast({ variant: 'destructive', title: 'Error', description: 'Failed to load photo album for editing.' });
        } finally {
          setLoading(false);
        }
      };
      fetchReportData();
    } else {
      setError('No album ID provided.');
      setLoading(false);
    }
  }, [id, toast]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Loading photo album...</p>
        </div>
      </AppLayout>
    );
  }

  // Allow creation even if there was an error finding the initial doc
  if (error && !initialData) {
     return (
        <AppLayout>
            <div className="flex justify-center">
                <ProjectPhotosManager formId={id} />
            </div>
        </AppLayout>
     )
  }

  return (
    <AppLayout>
      <div className="flex justify-center">
        <ProjectPhotosManager initialData={initialData} formId={id} />
      </div>
    </AppLayout>
  );
}
