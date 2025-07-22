"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import ProjectPhotosForm from '@/components/ProjectPhotosForm';
import { getProjectPhotoReportById } from '@/services/firestoreService';
import type { ProjectPhotoReportDocument } from '@/types/forms';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function EditProjectPhotosPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [initialData, setInitialData] = useState<ProjectPhotoReportDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (id) {
      const fetchReportData = async () => {
        setLoading(true);
        setError(null);
        try {
          const data = await getProjectPhotoReportById(id);
          if (data) {
            setInitialData(data);
          } else {
            setError('Project Photos report not found.');
            toast({ variant: 'destructive', title: 'Error', description: 'Report not found.' });
          }
        } catch (err) {
          console.error("Error fetching Project Photos report data:", err);
          setError('Failed to load report data.');
          toast({ variant: 'destructive', title: 'Error', description: 'Failed to load report data for editing.' });
        } finally {
          setLoading(false);
        }
      };
      fetchReportData();
    } else {
        setError('No report ID provided.');
        setLoading(false);
    }
  }, [id, toast]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Loading report data...</p>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] text-destructive">
          <AlertTriangle className="h-12 w-12 mb-4" />
          <p className="text-xl font-semibold">Error Loading Report</p>
          <p>{error}</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex justify-center">
        <ProjectPhotosForm initialData={initialData} formId={id} />
      </div>
    </AppLayout>
  );
}
