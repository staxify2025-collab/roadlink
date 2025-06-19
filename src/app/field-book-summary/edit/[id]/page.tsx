
"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import FieldBookTableSummary from '@/components/FieldBookTableSummary';
import { getFieldBookEntryById } from '@/services/firestoreService';
import type { FieldBookEntryDocument } from '@/types/forms';
import { Loader2, AlertTriangle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function EditFieldBookSummaryPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [initialData, setInitialData] = useState<FieldBookEntryDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (id) {
      const fetchEntryData = async () => {
        setLoading(true);
        setError(null);
        try {
          const data = await getFieldBookEntryById(id, "fieldBookSummaryEntries");
          if (data) {
            setInitialData(data);
          } else {
            setError('Field Book Summary entry not found.');
            toast({ variant: 'destructive', title: 'Error', description: 'Entry not found.' });
          }
        } catch (err) {
          console.error("Error fetching Field Book Summary entry data:", err);
          setError('Failed to load entry data.');
          toast({ variant: 'destructive', title: 'Error', description: 'Failed to load entry data for editing.' });
        } finally {
          setLoading(false);
        }
      };
      fetchEntryData();
    } else {
        setError('No entry ID provided.');
        setLoading(false);
    }
  }, [id, toast]);

  if (loading) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="mt-4 text-muted-foreground">Loading entry data...</p>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)] text-destructive">
          <AlertTriangle className="h-12 w-12 mb-4" />
          <p className="text-xl font-semibold">Error Loading Entry</p>
          <p>{error}</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <FieldBookTableSummary initialData={initialData} formId={id} entryType="summary" />
    </AppLayout>
  );
}

    