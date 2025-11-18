
"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getAldotFormById } from '@/services/firestoreService';
import type { AldotFormData } from '@/types/forms';
import { Loader2, AlertTriangle, CalendarDays, CloudSun, Users, Shovel, BarChart3, AlertTriangle as AlertIcon } from 'lucide-react';
import { format } from 'date-fns';
import type { Timestamp } from 'firebase/firestore';

const formatDateSafe = (date: string | Timestamp | undefined): string => {
    if (!date) return 'N/A';
    try {
        // If the date is already a string like '2024-07-26', new Date() will parse it in local time.
        // Appending 'T00:00:00Z' forces it to be parsed as UTC, avoiding timezone-off-by-one errors.
        const d = (date instanceof Timestamp) 
            ? date.toDate() 
            : new Date(date.includes('T') ? date : date + 'T00:00:00Z');
        return format(d, 'PPP'); // e.g., Jun 21, 2024
    } catch (e) {
        return 'Invalid Date';
    }
};

export default function PrintAldotFormPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [form, setForm] = useState<AldotFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const fetchReport = async () => {
        try {
          const data = await getAldotFormById(id);
          if (data) {
            setForm(data);
          } else {
            setError("Form not found.");
          }
        } catch (err) {
          setError("Failed to load form data.");
        } finally {
          setLoading(false);
        }
      };
      fetchReport();
    }
  }, [id]);

  useEffect(() => {
    if (form) {
      setTimeout(() => {
        window.print();
      }, 500);
    }
  }, [form]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
        <p className="mt-4">Loading form for printing...</p>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-red-600">
        <AlertTriangle className="h-12 w-12 mb-4" />
        <p className="text-xl font-semibold">Error</p>
        <p>{error || "Could not load the form."}</p>
      </div>
    );
  }
  
  return (
    <div className="p-8 font-sans bg-white text-black">
      <style jsx global>{`
        @media print {
          body { -webkit-print-color-adjust: exact; }
          .no-print { display: none; }
        }
        .section-title {
          font-size: 1.25rem;
          font-weight: 600;
          border-bottom: 1px solid #e5e7eb;
          padding-bottom: 0.5rem;
          margin-bottom: 1rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .field-group {
          margin-bottom: 0.75rem;
        }
        .field-label {
          font-weight: 600;
          color: #4b5563;
          font-size: 0.9rem;
        }
        .field-value {
          color: #1f2937;
          white-space: pre-wrap;
          word-break: break-word;
        }
      `}</style>

      <header className="mb-8 border-b-2 border-gray-300 pb-4">
        <h1 className="text-3xl font-bold text-gray-800">ALDOT Daily Report of Construction - BC-101</h1>
        <div className="flex justify-between mt-2 text-sm text-gray-600">
          <span>Project: {form.projectName}</span>
          <span>Report ID: {form.id}</span>
        </div>
      </header>
      
      {/* Section 1: Project & Date Info */}
      <section className="mb-6">
        <h2 className="section-title"><CalendarDays className="h-5 w-5" /> Project & Date Information</h2>
        <div className="grid grid-cols-3 gap-x-8 gap-y-2">
            <div className="field-group"><div className="field-label">Date</div><div className="field-value">{formatDateSafe(form.date)}</div></div>
            <div className="field-group"><div className="field-label">Day of Week</div><div className="field-value">{form.dayOfWeek}</div></div>
            <div className="field-group"><div className="field-label">Work Day No.</div><div className="field-value">{form.workDayNumber}</div></div>
        </div>
      </section>
      
      {/* Section 2: Weather & Work Hours */}
      <section className="mb-6">
        <h2 className="section-title"><CloudSun className="h-5 w-5" /> Weather & Work Schedule</h2>
        <div className="grid grid-cols-3 gap-x-8 gap-y-4">
            <div className="field-group col-span-1"><div className="field-label">Weather Conditions</div><div className="field-value">{form.weather}</div></div>
            <div className="field-group"><div className="field-label">Temp. High (°F)</div><div className="field-value">{form.tempHigh}</div></div>
            <div className="field-group"><div className="field-label">Temp. Low (°F)</div><div className="field-value">{form.tempLow}</div></div>
            <div className="field-group"><div className="field-label">Time Work Started</div><div className="field-value">{form.timeWorkStarted}</div></div>
            <div className="field-group"><div className="field-label">Time Work Ended</div><div className="field-value">{form.timeWorkEnded}</div></div>
            <div className="field-group"><div className="field-label">Total Hours</div><div className="field-value">{form.totalHoursWorked}</div></div>
        </div>
      </section>

      {/* Section 3: Contractor & Personnel */}
      <section className="mb-6">
        <h2 className="section-title"><Users className="h-5 w-5" /> Contractor & Personnel</h2>
        <div className="grid grid-cols-3 gap-x-8 gap-y-4">
            <div className="field-group col-span-3"><div className="field-label">Contractor</div><div className="field-value">{form.contractor}</div></div>
            <div className="field-group"><div className="field-label">Superintendent</div><div className="field-value">{form.contractorSupt}</div></div>
            <div className="field-group"><div className="field-label">Foreman</div><div className="field-value">{form.contractorForeman}</div></div>
            <div className="field-group"><div className="field-label">Operators</div><div className="field-value">{form.contractorOperators}</div></div>
            <div className="field-group"><div className="field-label">Skilled Laborers</div><div className="field-value">{form.contractorSkilledLaborers}</div></div>
            <div className="field-group"><div className="field-label">Unskilled Laborers</div><div className="field-value">{form.contractorUnskilledLaborers}</div></div>
            <div className="field-group col-span-3"><div className="field-label">Engineering Personnel</div><div className="field-value">{form.engineeringPersonnel}</div></div>
            <div className="field-group"><div className="field-label">E&I Hours</div><div className="field-value">{form.eiHours}</div></div>
            <div className="field-group"><div className="field-label">E&I Vehicle Hours</div><div className="field-value">{form.eiVehicleHours}</div></div>
        </div>
      </section>

      {/* Section 4: Operations & Materials */}
       <section className="mb-6">
        <h2 className="section-title"><Shovel className="h-5 w-5" /> Operations & Materials</h2>
        <div className="space-y-4">
            <div className="field-group"><div className="field-label">Details of Daily Operations</div><div className="field-value">{form.workPerformed || "N/A"}</div></div>
            <div className="field-group"><div className="field-label">Equipment on Site</div><div className="field-value">{form.equipment || "N/A"}</div></div>
            <div className="field-group"><div className="field-label">Materials Received</div><div className="field-value">{form.materialsReceived || "N/A"}</div></div>
        </div>
      </section>
      
      {/* Section 5: Totals & Quantities */}
      <section className="mb-6">
        <h2 className="section-title"><BarChart3 className="h-5 w-5" /> Daily Totals & Quantities</h2>
        <div className="grid grid-cols-3 gap-x-8 gap-y-4">
          <div className="field-group"><div className="field-label">Tonnage</div><div className="field-value">{form.totalTonnage}</div></div>
          <div className="field-group"><div className="field-label">Square Yardage</div><div className="field-value">{form.totalSquareYardage}</div></div>
          <div className="field-group"><div className="field-label">Avg. Rate</div><div className="field-value">{form.avgRate}</div></div>
          <div className="field-group"><div className="field-label">Tack Gallons</div><div className="field-value">{form.tackGallons}</div></div>
          <div className="field-group"><div className="field-label">Temp. Stripe (Broken)</div><div className="field-value">{form.tempStripeBroken}</div></div>
          <div className="field-group"><div className="field-label">Temp. Stripe (Solid)</div><div className="field-value">{form.tempStripeSolid}</div></div>
        </div>
      </section>
      
       {/* Section 6: Issues & Inspector */}
      <section className="mb-6">
        <h2 className="section-title"><AlertIcon className="h-5 w-5" /> Issues & Inspector</h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
            <div className="field-group col-span-1"><div className="field-label">Delays or Problems Encountered</div><div className="field-value">{form.delays || "None reported"}</div></div>
            <div className="field-group col-span-1"><div className="field-label">Inspector Name</div><div className="field-value">{form.inspectorName}</div></div>
        </div>
      </section>

      <footer className="mt-12 pt-4 text-center text-xs text-gray-500 border-t border-gray-300 no-print">
        <p>This report was generated using RoadLink 2400.</p>
      </footer>
    </div>
  );
}
    