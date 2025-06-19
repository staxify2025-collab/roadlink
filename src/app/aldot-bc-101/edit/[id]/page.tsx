
"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import AldotBc101Form from '@/components/AldotBc101Form';
import { getAldotFormById } from '@/services/firestoreService';
import type { AldotFormData } from '@/types/forms';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function EditAldotBc101Page() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [initialData, setInitialData] = useState<AldotFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (id) {
      const fetchFormData = async () => {
        setLoading(true);
        setError(null);
        try {
          const data = await getAldotFormById(id);
          if (data) {
            setInitialData(data);
          } else {
            setError('ALDOT BC-101 form not found.');
            toast({ variant: 'destructive', title: 'Error', description: 'Form not found.' });
          }
        } catch (err) {
          console.error("Error fetching ALDOT form data:", err);
          setError('Failed to load form data.');
          toast({ variant: 'destructive', title: 'Error', description: 'Failed to load form data for editing.' });
        } finally {
          setLoading(false);
        }
      };
      fetchFormData();
    } else {
        setError('No form ID provided.');
        setLoading(false);
    }
  }, [id, toast]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Loading form data...</p>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] text-destructive">
          <AlertTriangle className="h-12 w-12 mb-4" />
          <p className="text-xl font-semibold">Error Loading Form</p>
          <p>{error}</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex justify-center">
        <AldotBc101Form initialData={initialData} formId={id} />
      </div>
    </AppLayout>
  );
}

    