
"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import RoadAssessmentForm from '@/components/RoadAssessmentForm';
import { getRoadAssessmentById } from '@/services/firestoreService';
import type { RoadAssessmentDocument } from '@/types/forms';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function EditRoadAssessmentPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [initialData, setInitialData] = useState<RoadAssessmentDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (id) {
      const fetchReportData = async () => {
        setLoading(true);
        setError(null);
        try {
          const data = await getRoadAssessmentById(id);
          if (data) {
            setInitialData(data);
          } else {
            setError('Road assessment not found.');
            toast({ variant: 'destructive', title: 'Error', description: 'Assessment not found.' });
          }
        } catch (err) {
          console.error("Error fetching road assessment data:", err);
          setError('Failed to load assessment data.');
          toast({ variant: 'destructive', title: 'Error', description: 'Failed to load assessment data for editing.' });
        } finally {
          setLoading(false);
        }
      };
      fetchReportData();
    } else {
        setError('No assessment ID provided.');
        setLoading(false);
    }
  }, [id, toast]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Loading assessment data...</p>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] text-destructive">
          <AlertTriangle className="h-12 w-12 mb-4" />
          <p className="text-xl font-semibold">Error Loading Assessment</p>
          <p>{error}</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex justify-center">
        <RoadAssessmentForm initialData={initialData} formId={id} />
      </div>
    </AppLayout>
  );
}
