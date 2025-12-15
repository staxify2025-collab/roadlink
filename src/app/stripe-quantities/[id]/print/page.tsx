
"use client";
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getStripeQuantitiesById } from '@/services/firestoreService';
import type { StripeQuantitiesDocument, StripeQuantitiesRow } from '@/types/forms';
import { Loader2, AlertTriangle, Ruler, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import type { Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';

const formatDateSafe = (dateValue: string | Timestamp | undefined): string => {
    if (!dateValue) return 'N/A';
    try {
        const d = (dateValue instanceof Timestamp) ? dateValue.toDate() : new Date(dateValue);
        // If the date is already a string like '2024-07-26', new Date() will parse it in UTC if no timezone is present. 
        // Adding 'T00:00:00' makes the intent clear.
        const date = (typeof dateValue === 'string' && !dateValue.includes('T'))
            ? new Date(dateValue + 'T00:00:00')
            : d;
        return format(date, 'PPP'); // e.g., Jul 26, 2024
    } catch (e) {
        return 'Invalid Date';
    }
};

const columns = [
  { key: 'stations', label: 'Stations' },
  { key: 'footage', label: 'Footage (ft)' },
  { key: 'mileage', label: 'Mileage (mi)' },
  { key: 'type', label: 'Type' },
  { key: 'color', label: 'Color' },
];

export default function PrintStripeQuantitiesPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [entry, setEntry] = useState<StripeQuantitiesDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const fetchEntry = async () => {
        try {
          const data = await getStripeQuantitiesById(id);
          if (data) {
            setEntry(data);
          } else {
            setError("Stripe Quantities entry not found.");
          }
        } catch (err) {
          setError("Failed to load Stripe Quantities data.");
        } finally {
          setLoading(false);
        }
      };
      fetchEntry();
    }
  }, [id]);

  useEffect(() => {
    if (entry) {
      setTimeout(() => {
        window.print();
      }, 500);
    }
  }, [entry]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
        <p className="mt-4">Loading entry for printing...</p>
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-red-600">
        <AlertTriangle className="h-12 w-12 mb-4" />
        <p className="text-xl font-semibold">Error</p>
        <p>{error || "Could not load the entry."}</p>
        <Button onClick={() => router.push('/dashboard')} className="mt-4 no-print">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
        </Button>
      </div>
    );
  }

  const totalMileage = entry.rows.reduce((sum, row) => sum + parseFloat(row.mileage || '0'), 0);

  return (
    <div className="p-8 font-sans bg-white text-black">
      <style jsx global>{`
        @media print {
          body { -webkit-print-color-adjust: exact; }
          .no-print { display: none; }
        }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ccc; padding: 6px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; }
        .total-row td { background-color: #e8f5e9 !important; font-weight: bold; }
      `}</style>

      <header className="mb-6 border-b-2 border-gray-400 pb-3">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <Ruler /> Stripe Quantities
        </h1>
        <div className="flex justify-between mt-2 text-sm text-gray-600">
          <span>Project: {entry.projectName}</span>
          <span>Date: {formatDateSafe(entry.reportDate)}</span>
        </div>
      </header>

      <section>
        <table>
          <thead>
            <tr>
              <th className="w-8">#</th>
              {columns.map(col => <th key={col.key}>{col.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {entry.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                <td>{rowIndex + 1}</td>
                {columns.map(col => (
                  <td key={col.key}>{row[col.key as keyof StripeQuantitiesRow] || ''}</td>
                ))}
              </tr>
            ))}
             <tr className="total-row">
                <td colSpan={3} className="text-right font-bold">Total Mileage:</td>
                <td colSpan={2} className="font-bold">{totalMileage.toFixed(2)} mi</td>
            </tr>
          </tbody>
        </table>
        {entry.rows.length === 0 && <p className="mt-4">No data recorded for this entry.</p>}
      </section>

      <footer className="mt-10 pt-4 text-center text-xs text-gray-500 border-t border-gray-300 no-print">
        <Button onClick={() => router.push('/dashboard')} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
        </Button>
        <p>This report was generated using RoadLink 2400.</p>
      </footer>
    </div>
  );
}
