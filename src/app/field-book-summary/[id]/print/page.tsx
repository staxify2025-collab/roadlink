
"use client";
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getFieldBookEntryById } from '@/services/firestoreService';
import type { FieldBookEntryDocument, FieldBookRow } from '@/types/forms';
import { Loader2, AlertTriangle, BookOpen, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import type { Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';

const formatDateSafe = (dateValue: Timestamp | undefined): string => {
  if (!dateValue) return 'N/A';
  try {
    const date = dateValue.toDate();
    return format(date, 'PPP p'); // e.g., Jun 21, 2024 4:30 PM
  } catch (error) {
    return 'Invalid Date';
  }
};

const columns = [
  { key: 'sta1', label: 'STA 1' },
  { key: 'sta2', label: 'STA 2' },
  { key: 'length', label: 'Length' },
  { key: 'width', label: 'Width' },
  { key: 'sy', label: 'SY' },
  { key: 'ticket', label: 'Ticket #' },
  { key: 'tons', label: 'Tons' },
  { key: 'totalTons', label: 'Total Tons' },
  { key: 'lbs', label: 'LBS' },
  { key: 'rate', label: 'Rate' },
  { key: 'remarks', label: 'Remarks' },
];

export default function PrintFieldBookSummaryPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [entry, setEntry] = useState<FieldBookEntryDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const fetchEntry = async () => {
        try {
          const data = await getFieldBookEntryById(id, "fieldBookSummaryEntries");
          if (data) {
            setEntry(data);
          } else {
            setError("Field Book Summary entry not found.");
          }
        } catch (err) {
          setError("Failed to load Field Book Summary data.");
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

  const nonEmptyRows = entry.rows.filter(row => 
    Object.values(row).some(val => typeof val === 'string' && val.trim() !== '' && val !== '0' && val !== '0.00')
  );

  return (
    <div className="p-4 font-sans bg-white text-black text-xs">
      <style jsx global>{`
        @media print {
          body { -webkit-print-color-adjust: exact; }
          .no-print { display: none; }
          @page { size: landscape; margin: 0.5in; }
        }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ccc; padding: 4px; text-align: left; }
        th { background-color: #f2f2f2; font-weight: bold; }
        .summary-row { background-color: #e8f5e9 !important; font-weight: bold; }
      `}</style>

      <header className="mb-4 border-b-2 border-gray-400 pb-2">
        <h1 className="text-2xl font-bold text-gray-800">Field Book (5-Ticket Summary)</h1>
        <div className="flex justify-between mt-1 text-sm text-gray-600">
          <span>Project: {entry.projectName}</span>
          <span>Last Updated: {formatDateSafe(entry.updatedAt)}</span>
        </div>
      </header>
      
      <section>
        <table>
          <thead>
            <tr>
              <th className="w-8">Row</th>
              {columns.map(col => <th key={col.key}>{col.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {nonEmptyRows.map((row, rowIndex) => {
              const originalIndex = entry.rows.findIndex(r => r === row);
              const isSummaryRow = (originalIndex + 1) % 5 === 0;
              return (
                <tr key={rowIndex} className={isSummaryRow ? 'summary-row' : ''}>
                  <td>{originalIndex + 1}</td>
                  {columns.map(col => (
                    <td key={col.key}>{row[col.key as keyof FieldBookRow] || ''}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
        {nonEmptyRows.length === 0 && <p>No data recorded for this entry.</p>}
      </section>

      <footer className="mt-8 pt-4 text-center text-xs text-gray-500 border-t border-gray-300 no-print">
        <Button onClick={() => router.push('/dashboard')} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
        </Button>
        <p>This report was generated using RoadLink 2400.</p>
      </footer>
    </div>
  );
}
