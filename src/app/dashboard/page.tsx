"use client";
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye, Loader2, AlertTriangle, BookOpenText, ClipboardEdit, ListChecks, Edit, Camera, FileDown } from 'lucide-react';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { 
    getRecentAldotForms, 
    getRecentFieldBookEntries,
    getRecentFieldBookSummaryEntries,
    getRecentDefectReports
} from '@/services/firestoreService';
import type { DashboardAldotFormEntry, DashboardFieldBookEntry, DashboardDefectReportEntry } from '@/types/forms';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const formatDateSafe = (timestamp: any): string => {
  if (!timestamp) return 'N/A';
  // Check for Firestore Timestamp
  if (timestamp.toDate && typeof timestamp.toDate === 'function') {
    return format(timestamp.toDate(), 'MM/dd/yyyy hh:mm a');
  }
  // Check for string date from dashboard fetch
  if (typeof timestamp === 'string') {
      const date = new Date(timestamp);
      if (!isNaN(date.getTime())) {
          // If it's a date string like '7/19/2024', just return it.
          // If it's a full ISO string, format it.
          if (timestamp.includes('T')) {
             return format(date, 'MM/dd/yyyy hh:mm a');
          }
          return timestamp;
      }
  }
  // Fallback for Date objects
  const date = new Date(timestamp);
  if (!isNaN(date.getTime())) {
    return format(date, 'MM/dd/yyyy hh:mm a');
  }
  return 'Invalid Date';
};

export default function DashboardPage() {
  const [aldotForms, setAldotForms] = useState<DashboardAldotFormEntry[]>([]);
  const [fieldBookEntries, setFieldBookEntries] = useState<DashboardFieldBookEntry[]>([]);
  const [fieldBookSummaryEntries, setFieldBookSummaryEntries] = useState<DashboardFieldBookEntry[]>([]);
  const [defectReports, setDefectReports] = useState<DashboardDefectReportEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [aldot, fieldBook, fieldBookSummary, defects] = await Promise.all([
          getRecentAldotForms(20),
          getRecentFieldBookEntries(20),
          getRecentFieldBookSummaryEntries(20),
          getRecentDefectReports(20),
        ]);
        setAldotForms(aldot);
        setFieldBookEntries(fieldBook);
        setFieldBookSummaryEntries(fieldBookSummary);
        setDefectReports(defects);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        setError(`Failed to load some dashboard data: ${errorMessage}`);
        toast({ variant: "destructive", title: "Error", description: `Failed to load dashboard data. ${errorMessage}` });
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [toast]);

  const handleViewEntry = (type: 'ALDOT' | 'FieldBookStd' | 'FieldBookSummary' | 'DefectReport', id: string) => {
    let path = '';
    switch (type) {
      case 'ALDOT':
        path = `/aldot-bc-101/edit/${id}`;
        break;
      case 'FieldBookStd':
        path = `/field-book/edit/${id}`;
        break;
      case 'FieldBookSummary':
        path = `/field-book-summary/edit/${id}`;
        break;
      case 'DefectReport':
        path = `/reports/edit/${id}`;
        break;
      default:
        toast({
          variant: "destructive",
          title: "Error",
          description: "Unknown entry type for viewing/editing.",
        });
        return;
    }
    router.push(path);
  };

  const handleExportPdf = (id: string) => {
    const printUrl = `/reports/${id}/print`;
    window.open(printUrl, '_blank');
  };

  const renderLoadingErrorState = (loading: boolean, error: string | null, dataLength: number, typeName: string) => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ml-2">Loading {typeName}...</p>
        </div>
      );
    }
    if (error && dataLength === 0) { // Only show global error if specific data fails
      return (
        <div className="flex items-center justify-center py-4 text-destructive">
          <AlertTriangle className="h-8 w-8 mr-2" />
          <p>{error}</p>
        </div>
      );
    }
    if (dataLength === 0) {
      return <p className="text-center text-muted-foreground py-4">No {typeName} found.</p>;
    }
    return null; 
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        {error && !loading && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Loading Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <Camera className="h-7 w-7 text-primary" /> Recent Defect Reports
            </CardTitle>
            <CardDescription>Showing the last 20 submitted Defect Reports.</CardDescription>
          </CardHeader>
          <CardContent>
            {renderLoadingErrorState(loading, error, defectReports.length, "Defect Reports") || (
              <ScrollArea className="w-full rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Report Date</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Inspector</TableHead>
                      <TableHead>Attachments</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {defectReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>{formatDateSafe(report.reportDate)}</TableCell>
                        <TableCell>{report.title}</TableCell>
                        <TableCell>{report.inspectorName}</TableCell>
                        <TableCell>{report.attachmentCount}</TableCell>
                        <TableCell className="text-right space-x-2">
                          <Button variant="outline" size="sm" onClick={() => handleViewEntry('DefectReport', report.id)}>
                            <Edit className="mr-1 h-4 w-4" /> View/Edit
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => handleExportPdf(report.id)}>
                            <FileDown className="mr-1 h-4 w-4" /> PDF
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <ClipboardEdit className="h-7 w-7 text-primary" /> Recent ALDOT BC-101 Forms
            </CardTitle>
            <CardDescription>Showing the last 20 submitted ALDOT BC-101 daily reports.</CardDescription>
          </CardHeader>
          <CardContent>
            {renderLoadingErrorState(loading, error, aldotForms.length, "ALDOT BC-101 forms") || (
              <ScrollArea className="w-full rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Last Saved</TableHead>
                      <TableHead>Project Name</TableHead>
                      <TableHead>Form Date</TableHead>
                      <TableHead>Inspector</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {aldotForms.map((form) => (
                      <TableRow key={form.id}>
                        <TableCell>{formatDateSafe(form.updatedAt || form.createdAt)}</TableCell>
                        <TableCell>{form.projectName || 'N/A'}</TableCell>
                        <TableCell>{form.date}</TableCell>
                        <TableCell>{form.inspectorName || 'N/A'}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => handleViewEntry('ALDOT', form.id)}>
                            <Edit className="mr-1 h-4 w-4" /> View/Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <BookOpenText className="h-7 w-7 text-primary" /> Recent Standard Field Book Entries
            </CardTitle>
            <CardDescription>Showing the last 20 saved Standard Field Book entries.</CardDescription>
          </CardHeader>
          <CardContent>
            {renderLoadingErrorState(loading, error, fieldBookEntries.length, "Standard Field Book entries") || (
              <ScrollArea className="w-full rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Last Saved</TableHead>
                      <TableHead>Total Rows</TableHead>
                       <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fieldBookEntries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>{formatDateSafe(entry.updatedAt || entry.createdAt)}</TableCell>
                        <TableCell>{entry.rows ? entry.rows.length : 0}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => handleViewEntry('FieldBookStd', entry.id)}>
                            <Edit className="mr-1 h-4 w-4" /> View/Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <ListChecks className="h-7 w-7 text-primary" /> Recent 5-Ticket Summary Field Book Entries
            </CardTitle>
            <CardDescription>Showing the last 20 saved 5-Ticket Summary Field Book entries.</CardDescription>
          </CardHeader>
          <CardContent>
            {renderLoadingErrorState(loading, error, fieldBookSummaryEntries.length, "5-Ticket Summary entries") || (
              <ScrollArea className="w-full rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Last Saved</TableHead>
                      <TableHead>Total Rows</TableHead>
                       <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fieldBookSummaryEntries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>{formatDateSafe(entry.updatedAt || entry.createdAt)}</TableCell>
                        <TableCell>{entry.rows ? entry.rows.length : 0}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => handleViewEntry('FieldBookSummary', entry.id)}>
                            <Edit className="mr-1 h-4 w-4" /> View/Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
