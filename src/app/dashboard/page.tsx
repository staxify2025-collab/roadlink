
"use client";
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye, Loader2, AlertTriangle } from 'lucide-react';
import { getRecentAldotForms, getRecentFieldBookEntries } from '@/services/firestoreService';
import type { DashboardAldotFormEntry, DashboardFieldBookEntry } from '@/types/forms';
import { format } from 'date-fns';

export default function DashboardPage() {
  const [fieldBookEntries, setFieldBookEntries] = useState<DashboardFieldBookEntry[]>([]);
  const [aldotForms, setAldotForms] = useState<DashboardAldotFormEntry[]>([]);
  const [loadingFieldBook, setLoadingFieldBook] = useState(true);
  const [loadingAldotForms, setLoadingAldotForms] = useState(true);
  const [errorFieldBook, setErrorFieldBook] = useState<string | null>(null);
  const [errorAldotForms, setErrorAldotForms] = useState<string | null>(null);

  useEffect(() => {
    async function fetchFieldBookData() {
      try {
        setLoadingFieldBook(true);
        setErrorFieldBook(null);
        const entries = await getRecentFieldBookEntries(10);
        setFieldBookEntries(entries);
      } catch (err) {
        console.error(err);
        setErrorFieldBook(err instanceof Error ? err.message : "Failed to load field book entries.");
      } finally {
        setLoadingFieldBook(false);
      }
    }

    async function fetchAldotFormsData() {
      try {
        setLoadingAldotForms(true);
        setErrorAldotForms(null);
        const forms = await getRecentAldotForms(10);
        setAldotForms(forms);
      } catch (err) {
        console.error(err);
        setErrorAldotForms(err instanceof Error ? err.message : "Failed to load ALDOT forms.");
      } finally {
        setLoadingAldotForms(false);
      }
    }

    fetchFieldBookData();
    fetchAldotFormsData();
  }, []);

  const handleViewEntry = (id: string, type: string) => {
    alert(`Viewing ${type} entry ID: ${id}. (Detailed view not yet implemented)`);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    try {
        // If it's an ISO string from serverTimestamp (which becomes a Date object then toISOString)
        const date = new Date(dateString);
        return format(date, 'MM/dd/yyyy HH:mm');
    } catch (e) {
        // If it's already in a simple date format like "YYYY-MM-DD" from form input
        try {
            const parts = dateString.split('-');
            if (parts.length === 3) {
                 return format(new Date(parseInt(parts[0]), parseInt(parts[1])-1, parseInt(parts[2])), 'MM/dd/yyyy');
            }
        } catch (e2) {/* fall through */}
    }
    return dateString; // fallback
  };


  return (
    <AppLayout>
      <div className="space-y-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Recent Field Book Entries</CardTitle>
            <CardDescription>A list of recently saved field book data snapshots from Firestore.</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingFieldBook && <div className="flex justify-center items-center py-4"><Loader2 className="mr-2 h-6 w-6 animate-spin" /> Loading entries...</div>}
            {errorFieldBook && <div className="text-destructive flex items-center gap-2 py-4"><AlertTriangle className="h-5 w-5"/> {errorFieldBook}</div>}
            {!loadingFieldBook && !errorFieldBook && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Saved At</TableHead>
                    <TableHead>Entry Date</TableHead>
                    <TableHead># Rows</TableHead>
                    <TableHead>Entry Remarks</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fieldBookEntries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{formatDate(entry.createdAt)}</TableCell>
                      <TableCell>{formatDate(entry.entryDate)}</TableCell>
                      <TableCell>{entry.numberOfRows}</TableCell>
                      <TableCell className="truncate max-w-xs">{entry.entryRemarks}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => handleViewEntry(entry.id, 'Field Book')}>
                          <Eye className="mr-2 h-4 w-4" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {!loadingFieldBook && !errorFieldBook && fieldBookEntries.length === 0 && <p className="text-center text-muted-foreground py-4">No field book entries found in Firestore.</p>}
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Recent ALDOT BC-101 Forms</CardTitle>
            <CardDescription>A list of recently submitted ALDOT BC-101 daily reports from Firestore.</CardDescription>
          </CardHeader>
          <CardContent>
             {loadingAldotForms && <div className="flex justify-center items-center py-4"><Loader2 className="mr-2 h-6 w-6 animate-spin" /> Loading forms...</div>}
            {errorAldotForms && <div className="text-destructive flex items-center gap-2 py-4"><AlertTriangle className="h-5 w-5"/> {errorAldotForms}</div>}
            {!loadingAldotForms && !errorAldotForms && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project Name</TableHead>
                    <TableHead>Form Date</TableHead>
                    <TableHead>Work Day #</TableHead>
                    <TableHead>Contractor</TableHead>
                    <TableHead>Inspector</TableHead>
                    <TableHead>Saved At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {aldotForms.map((form) => (
                    <TableRow key={form.id}>
                      <TableCell>{form.projectName}</TableCell>
                      <TableCell>{formatDate(form.date)}</TableCell>
                      <TableCell>{form.workDayNumber}</TableCell>
                      <TableCell>{form.contractor}</TableCell>
                      <TableCell>{form.inspectorName}</TableCell>
                      <TableCell>{formatDate(form.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => handleViewEntry(form.id, 'ALDOT Form')}>
                          <Eye className="mr-2 h-4 w-4" /> View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            {!loadingAldotForms && !errorAldotForms && aldotForms.length === 0 && <p className="text-center text-muted-foreground py-4">No ALDOT forms found in Firestore.</p>}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
