
"use client";
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye, Loader2, AlertTriangle, BookOpenText, ClipboardEdit } from 'lucide-react';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { getRecentAldotForms, getRecentFieldBookEntries } from '@/services/firestoreService';
import type { DashboardAldotFormEntry, DashboardFieldBookEntry } from '@/types/forms';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

const formatDateSafe = (timestamp: any): string => {
  if (!timestamp) return 'N/A';
  try {
    // Check if it's a Firestore Timestamp object
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      return format(timestamp.toDate(), 'MM/dd/yyyy hh:mm a');
    }
    // Check if it's already a Date object or a string that can be parsed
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
  const [loadingAldot, setLoadingAldot] = useState(true);
  const [loadingFieldBook, setLoadingFieldBook] = useState(true);
  const [errorAldot, setErrorAldot] = useState<string | null>(null);
  const [errorFieldBook, setErrorFieldBook] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchAldotData = async () => {
      setLoadingAldot(true);
      setErrorAldot(null);
      try {
        const forms = await getRecentAldotForms(20);
        setAldotForms(forms);
      } catch (err) {
        console.error("Error fetching ALDOT forms:", err);
        setErrorAldot("Failed to load ALDOT BC-101 forms. Please check your connection or Firestore setup.");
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
        console.error("Error fetching Field Book entries:", err);
        setErrorFieldBook("Failed to load Field Book entries. Please check your connection or Firestore setup.");
        toast({ variant: "destructive", title: "Error", description: "Failed to load Field Book entries." });
      } finally {
        setLoadingFieldBook(false);
      }
    };

    fetchAldotData();
    fetchFieldBookData();
  }, [toast]);

  const handleViewEntry = (type: string, id: string) => {
    // In a real app, this would navigate to a detailed view of the entry
    // For now, we'll just show a toast.
    toast({
      title: "View Action",
      description: `Viewing ${type} entry ID: ${id}. (Detail view not yet implemented).`,
    });
    console.log(`Viewing ${type} entry: ${id}`);
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl font-semibold flex items-center gap-2">
              <ClipboardEdit className="h-7 w-7 text-primary" /> Recent ALDOT BC-101 Forms
            </CardTitle>
            <CardDescription>Showing the last 20 submitted ALDOT Construction Form BC-101 daily reports.</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingAldot && (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-2">Loading ALDOT forms...</p>
              </div>
            )}
            {errorAldot && !loadingAldot && (
              <div className="flex items-center justify-center py-4 text-destructive">
                <AlertTriangle className="h-8 w-8 mr-2" />
                <p>{errorAldot}</p>
              </div>
            )}
            {!loadingAldot && !errorAldot && aldotForms.length === 0 && (
              <p className="text-center text-muted-foreground py-4">No ALDOT BC-101 forms found.</p>
            )}
            {!loadingAldot && !errorAldot && aldotForms.length > 0 && (
              <ScrollArea className="w-full rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Project Name</TableHead>
                      <TableHead>Inspector</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {aldotForms.map((form) => (
                      <TableRow key={form.id}>
                        <TableCell>{form.date}</TableCell>
                        <TableCell>{form.projectName || 'N/A'}</TableCell>
                        <TableCell>{form.inspectorName || 'N/A'}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => handleViewEntry('ALDOT Form', form.id)}>
                            <Eye className="mr-1 h-4 w-4" /> View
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
              <BookOpenText className="h-7 w-7 text-primary" /> Recent Field Book Entries
            </CardTitle>
            <CardDescription>Showing the last 20 saved Field Book entries (snapshots of the entire table).</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingFieldBook && (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="ml-2">Loading Field Book entries...</p>
              </div>
            )}
            {errorFieldBook && !loadingFieldBook && (
              <div className="flex items-center justify-center py-4 text-destructive">
                <AlertTriangle className="h-8 w-8 mr-2" />
                <p>{errorFieldBook}</p>
              </div>
            )}
            {!loadingFieldBook && !errorFieldBook && fieldBookEntries.length === 0 && (
              <p className="text-center text-muted-foreground py-4">No Field Book entries found.</p>
            )}
            {!loadingFieldBook && !errorFieldBook && fieldBookEntries.length > 0 && (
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
                        <TableCell>{formatDateSafe(entry.createdAt)}</TableCell>
                        <TableCell>{entry.rows ? entry.rows.length : 0}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => handleViewEntry('Field Book', entry.id)}>
                            <Eye className="mr-1 h-4 w-4" /> View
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
