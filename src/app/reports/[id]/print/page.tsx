"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getDefectReportById } from '@/services/firestoreService';
import type { DefectReportDocument, MediaAttachment } from '@/types/forms';
import { Loader2, AlertTriangle, FileVideo, Camera } from 'lucide-react';
import Image from 'next/image';

// This is a simplified print-only layout.
export default function PrintReportPage() {
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : undefined;
  const [report, setReport] = useState<DefectReportDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      const fetchReport = async () => {
        try {
          const data = await getDefectReportById(id);
          if (data) {
            setReport(data);
          } else {
            setError("Report not found.");
          }
        } catch (err) {
          setError("Failed to load report data.");
        } finally {
          setLoading(false);
        }
      };
      fetchReport();
    }
  }, [id]);

  useEffect(() => {
    if (report) {
      // Delay printing to allow images to load
      setTimeout(() => {
        window.print();
      }, 1000);
    }
  }, [report]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
        <p className="mt-4">Loading report for printing...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-red-600">
        <AlertTriangle className="h-12 w-12 mb-4" />
        <p className="text-xl font-semibold">Error</p>
        <p>{error || "Could not load the report."}</p>
      </div>
    );
  }
  
  const formatDate = (dateString: string) => {
    try {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } catch {
        return "Invalid Date";
    }
  };

  return (
    <div className="p-8 font-sans bg-white text-black">
      <style jsx global>{`
        @media print {
          body { -webkit-print-color-adjust: exact; }
          .no-print { display: none; }
        }
        .page-break { page-break-before: always; }
      `}</style>

      <header className="mb-8 border-b-2 border-gray-300 pb-4">
        <h1 className="text-4xl font-bold text-gray-800">Defect Report</h1>
        <div className="flex justify-between mt-2 text-sm text-gray-600">
          <span>RoadLink 2400</span>
          <span>Report ID: {report.id}</span>
        </div>
      </header>
      
      <section className="mb-8">
        <h2 className="text-2xl font-semibold border-b border-gray-200 pb-2 mb-4">Report Details</h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2">
          <div><strong className="font-semibold text-gray-700">Title:</strong> {report.title}</div>
          <div><strong className="font-semibold text-gray-700">Date:</strong> {formatDate(report.reportDate)}</div>
          <div><strong className="font-semibold text-gray-700">Inspector:</strong> {report.inspectorName}</div>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold border-b border-gray-200 pb-2 mb-4">Attachments</h2>
        <div className="space-y-6">
          {report.attachments.map((attachment, index) => (
            <div key={index} className="p-4 border border-gray-200 rounded-lg">
              <h3 className="text-lg font-bold mb-2 flex items-center gap-2">
                {attachment.type === 'video' ? <FileVideo className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
                Attachment #{index + 1}: {attachment.fileName}
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-1">
                  {attachment.thumbnailUrl ? (
                    <img src={attachment.thumbnailUrl} alt={`Thumbnail for ${attachment.fileName}`} className="w-full h-auto rounded-md shadow-md border" />
                  ) : attachment.type === 'image' ? (
                     <img src={attachment.storagePath} alt={`Image for ${attachment.fileName}`} className="w-full h-auto rounded-md shadow-md border" />
                  ) : (
                    <div className="w-full aspect-video bg-gray-200 flex items-center justify-center rounded-md">
                        <span className="text-gray-500 text-sm">No Thumbnail</span>
                    </div>
                  )}
                </div>
                <div className="col-span-2">
                  <h4 className="font-semibold">Notes:</h4>
                  <p className="text-gray-700 whitespace-pre-wrap">{attachment.notes || 'No notes provided.'}</p>
                </div>
              </div>
               {attachment.type === 'video' && <p className="text-xs text-gray-500 mt-2">Note: This is a thumbnail. The full video is available in the app.</p>}
            </div>
          ))}
          {report.attachments.length === 0 && <p>No attachments for this report.</p>}
        </div>
      </section>

      <footer className="mt-12 pt-4 text-center text-xs text-gray-500 border-t border-gray-300 no-print">
        <p>This report was generated using RoadLink 2400.</p>
        <p>To print, use your browser's print function (Ctrl/Cmd + P). To save as PDF, select "Save as PDF" as the printer destination.</p>
      </footer>
    </div>
  );
}
