
"use client";
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye, Loader2, AlertTriangle, BookOpenText, ClipboardEdit, ListChecks, Edit } from 'lucide-react';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { 
    getRecentAldotForms, 
    getRecentFieldBookEntries,
    getRecentFieldBookSummaryEntries 
} from '@/services/firestoreService';
import type { DashboardAldotFormEntry, DashboardFieldBookEntry } from '@/types/forms';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const formatDateSafe = (timestamp: any): string => {
  if (!timestamp) return 'N/A';
  try {
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      return format(timestamp.toDate(), 'MM/dd/yyyy hh:mm a');
    }
    const date = new Date(timestamp);
    if (!isNaN(date.getTime())) {
      return format(date, 'MM/dd/yyyy hh:mm a');
    }
    return 'Invalid Date';
  } catch (error) {
    console.error("Error formatting date:", error, "Original value:", timestamp);
    return 'Error Date';
  }
};

export default function DashboardPage() {
  const [aldotForms, setAldotForms] = useState<DashboardAldotFormEntry[]>([]);
  const [fieldBookEntries, setFieldBookEntries] = useState<DashboardFieldBookEntry[]>([]);
  const [fieldBookSummaryEntries, setFieldBookSummaryEntries] = useState<DashboardFieldBookEntry[]>([]);
  
  const [loadingAldot, setLoadingAldot] = useState(true);
  const [loadingFieldBook, setLoadingFieldBook] = useState(true);
  const [loadingFieldBookSummary, setLoadingFieldBookSummary] = useState(true);

  const [errorAldot, setErrorAldot] = useState<string | null>(null);
  const [errorFieldBook, setErrorFieldBook] = useState<string | null>(null);
  const [errorFieldBookSummary, setErrorFieldBookSummary] = useState<string | null>(null);
  
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const fetchAldotData = async () => {
      setLoadingAldot(true);
      setErrorAldot(null);
      try {
        const forms = await getRecentAldotForms(20);
        setAldotForms(forms);
      } catch (err) {
        console.error("Error fetching ALDOT forms:", err);
        setErrorAldot("Failed to load ALDOT BC-101 forms.");
        toast({ variant: "destructive", title: "Error", description: "Failed to load ALDOT BC-101 forms." });
      } finally {
        setLoadingAldot(false);
      }
    };

    const fetchFieldBookData = async () => {
      setLoadingFieldBook(true);
      setErrorFieldBook(null);
      try {
        const entries = await getRecentFieldBookEntries(20);
        setFieldBookEntries(entries);
      } catch (err) {
        console.error("Error fetching Standard Field Book entries:", err);
        setErrorFieldBook("Failed to load Standard Field Book entries.");
        toast({ variant: "destructive", title: "Error", description: "Failed to load Standard Field Book entries." });
      } finally {
        setLoadingFieldBook(false);
      }
    };

    const fetchFieldBookSummaryData = async () => {
      setLoadingFieldBookSummary(true);
      setErrorFieldBookSummary(null);
      try {
        const entries = await getRecentFieldBookSummaryEntries(20);
        setFieldBookSummaryEntries(entries);
      } catch (err) {
        console.error("Error fetching Field Book Summary entries:", err);
        setErrorFieldBookSummary("Failed to load Field Book Summary entries.");
        toast({ variant: "destructive", title: "Error", description: "Failed to load Field Book Summary entries." });
      } finally {
        setLoadingFieldBookSummary(false);
      }
    };

    fetchAldotData();
    fetchFieldBookData();
    fetchFieldBookSummaryData();
  }, [toast]);

  const handleViewEntry = (type: 'ALDOT' | 'FieldBookStd' | 'FieldBookSummary', id: string) => {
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

  const renderLoadingErrorState = (loading: boolean, error: string | null, dataLength: number, typeName: string) => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ml-2">Loading {typeName}...</p>
        </div>
      );
    }
    if (error) {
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
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <ClipboardEdit className="h-7 w-7 text-primary" /> Recent ALDOT BC-101 Forms
            </CardTitle>
            <CardDescription>Showing the last 20 submitted ALDOT BC-101 daily reports.</CardDescription>
          </CardHeader>
          <CardContent>
            {renderLoadingErrorState(loadingAldot, errorAldot, aldotForms.length, "ALDOT BC-101 forms") || (
              <ScrollArea className="w-full rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Saved At</TableHead>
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
            {renderLoadingErrorState(loadingFieldBook, errorFieldBook, fieldBookEntries.length, "Standard Field Book entries") || (
              <ScrollArea className="w-full rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Saved At</TableHead>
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
            {renderLoadingErrorState(loadingFieldBookSummary, errorFieldBookSummary, fieldBookSummaryEntries.length, "5-Ticket Summary entries") || (
              <ScrollArea className="w-full rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Saved At</TableHead>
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

    