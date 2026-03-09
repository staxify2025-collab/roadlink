
"use client";
import { useState, type ChangeEvent, type FC, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Download, RefreshCw, Save, Loader2, Edit, FileDown } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { useAuth } from '@/contexts/AuthContext';
import { saveFieldBookEntry, updateFieldBookEntry } from '@/services/firestoreService';
import type { FieldBookRow, FieldBookEntryDocument } from '@/types/forms';
import { useRouter } from 'next/navigation';
import { Label } from '@/components/ui/label';
import SimpleCalculator from './SimpleCalculator';

const generateInitialRows = (count: number): FieldBookRow[] => 
  Array(count).fill(null).map((_, index) => ({
    id: index, 
    sta1: '',
    sta2: '',
    length: '',
    width: '',
    sy: '',
    ticket: '',
    tons: '',
    totalTons: '', 
    lbs: '',
    rate: '',
    remarks: '',
  }));

const columns = [
  { key: 'sta1', label: 'STA 1' },
  { key: 'sta2', label: 'STA 2' },
  { key: 'length', label: 'Length (ft)' },
  { key: 'width', label: 'Width (ft)' },
  { key: 'sy', label: 'SY' },
  { key: 'ticket', label: 'TICKET #' },
  { key: 'tons', label: 'TONS' },
  { key: 'totalTons', label: 'TOTAL TONS' },
  { key: 'lbs', label: 'LBS' },
  { key: 'rate', label: 'RATE (lbs/SY)' },
  { key: 'remarks', label: 'REMARKS' },
];

const calculateRowFields = (row: FieldBookRow): FieldBookRow => {
  const newRow = { ...row };
  const tons = parseFloat(newRow.tons);
  const sy = parseFloat(newRow.sy);

  // Calculate LBS if TONS is valid
  if (!isNaN(tons) && tons > 0) {
    newRow.lbs = (tons * 2000).toFixed(0);
  } else {
    newRow.lbs = '';
  }

  // Calculate RATE if LBS and SY are valid
  const lbs = parseFloat(newRow.lbs);
  if (!isNaN(lbs) && lbs > 0 && !isNaN(sy) && sy > 0) {
    newRow.rate = (lbs / sy).toFixed(2);
  } else {
    newRow.rate = '';
  }
  
  return newRow;
};


interface FieldBookTableProps {
    initialData?: FieldBookEntryDocument | null;
    formId?: string | null;
    entryType?: 'standard'; 
}

const FieldBookTable: FC<FieldBookTableProps> = ({ initialData = null, formId: propFormId = null }) => {
  const [projectName, setProjectName] = useState('');
  const [rows, setRows] = useState<FieldBookRow[]>(generateInitialRows(70));
  const { toast } = useToast();
  const router = useRouter();
  const { tenantId } = useAuth();
  const [formId, setFormId] = useState<string | null>(propFormId);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  const [isSaving, setIsSaving] = useState(false);
  
  useEffect(() => {
    if (initialData && propFormId) {
        const mappedRows = generateInitialRows(70);
        initialData.rows.forEach((row, index) => {
            if (index < mappedRows.length) {
                mappedRows[index] = { ...mappedRows[index], ...row, id: index };
            }
        });
      setRows(mappedRows.map(calculateRowFields)); // Recalculate on load
      setProjectName(initialData.projectName || '');
      setFormId(propFormId);
      setIsEditMode(true);
    } else {
      setRows(generateInitialRows(70));
      setProjectName('');
      setFormId(null);
      setIsEditMode(false);
    }
  }, [initialData, propFormId]);


  const handleInputChange = (index: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      const currentRow = { ...newRows[index], [field]: value };
      newRows[index] = calculateRowFields(currentRow);
      return newRows;
    });
  };

  const handleProjectNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setProjectName(e.target.value);
  }

  const handleSave = async () => {
    setIsSaving(true);
    const nonEmptyRowsData = rows.filter(row => 
        Object.values(row).some(val => typeof val === 'string' && val.trim() !== '')
    ).map(({id, ...rest}) => rest);

    if (nonEmptyRowsData.length === 0 && !projectName) {
        toast({ title: "Nothing to save", description: "Please enter a project name or some data.", variant: "destructive" });
        setIsSaving(false);
        return;
    }
    if (!tenantId) {
        toast({ title: "Error", description: "You must be signed in with a valid tenant to save data.", variant: "destructive" });
        setIsSaving(false);
        return;
    }
    
    const payload = { projectName, rows: nonEmptyRowsData, entryType: 'standard' as const };
    
    try {
        if (formId) {
            await updateFieldBookEntry(formId, payload, "fieldBookEntries");
            toast({ title: "Entry Updated!", description: "Field book has been successfully updated." });
        } else {
            const newId = await saveFieldBookEntry(payload, "fieldBookEntries", tenantId);
            if (newId) {
                setFormId(newId);
                setIsEditMode(true);
                toast({ title: "Entry Saved!", description: "New field book has been created." });
                router.replace(`/field-book/edit/${newId}`, { scroll: false });
            }
        }
    } catch(e) {
        console.error("Save Error:", e);
        toast({ variant: 'destructive', title: "Save Error", description: "Could not save the field book." });
    } finally {
        setIsSaving(false);
    }
  };
  
  const recalculateAllRows = () => {
    setRows(prevRows => prevRows.map(row => calculateRowFields(row)));
     toast({
        title: "Recalculated",
        description: "All dependent fields (LBS, Rate) have been updated.",
    });
  };

  const exportToCSV = () => {
    const nonEmptyRows = rows.filter(row => 
        Object.values(row).some(val => typeof val === 'string' && val.trim() !== '')
    );

    if (nonEmptyRows.length === 0) {
        toast({
            variant: "destructive",
            title: "No Data",
            description: "Cannot export an empty field book. Please enter some data.",
        });
        return;
    }

    const header = columns.map(c => c.label).join(',') + '\n';
    const csvRowsData = nonEmptyRows.map(row => 
      columns.map(col => `"${(row[col.key as keyof FieldBookRow] || '').toString().replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    
    const csvString = header + csvRowsData;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `field_book_export${formId ? `_id-${formId}` : ''}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast({
        title: "CSV Exported",
        description: "Field book data has been exported to CSV.",
      });
    }
  };

  const handleDownloadPdf = () => {
    if (formId) {
      const printUrl = `/field-book/${formId}/print`;
      window.open(printUrl, '_blank');
    }
  };
  
  const cardTitle = isEditMode ? "Edit Field Book Entry" : "Field Book";
  const cardDescription = isEditMode ? `Editing entry ID: ${formId}.` : "Enter field data. LBS and Rate are auto-calculated from Tons & SY.";
  
  return (
    <div className="space-y-6">
      <SimpleCalculator />
      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex-grow">
              <CardTitle className="text-2xl font-semibold">{cardTitle}</CardTitle>
              <CardDescription>{cardDescription}</CardDescription>
            </div>
          </div>
          <div className="mt-4">
              <Label htmlFor="projectName">Project Name/Number</Label>
              <Input 
                  id="projectName" 
                  name="projectName" 
                  value={projectName} 
                  onChange={handleProjectNameChange} 
                  placeholder="Enter project name to group entries"
                  className="max-w-md"
                  required 
              />
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="w-full rounded-md border">
            <Table className="whitespace-nowrap">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px] sticky left-0 bg-card z-10">Row</TableHead>
                  {columns.map((col) => {
                    const isCalculated = ['lbs', 'rate'].includes(col.key);
                    return (
                        <TableHead key={col.key} className="min-w-[100px] px-2 text-center">
                            {col.label} {isCalculated && <span className="text-xs text-muted-foreground">(auto)</span>}
                        </TableHead>
                    );
                  })}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, rowIndex) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium sticky left-0 bg-card z-10">{rowIndex + 1}</TableCell>
                    {columns.map((col) => {
                      const key = col.key as keyof Omit<FieldBookRow, 'id'>;
                      const isCalculated = ['lbs', 'rate'].includes(key as string);
                      return (
                      <TableCell key={col.key} className="p-1">
                        <Input
                          type="text"
                          value={row[key]}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            handleInputChange(rowIndex, key, e.target.value)
                          }
                          readOnly={isCalculated}
                          className={`w-full h-8 text-sm px-2 ${isCalculated ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : ''}`}
                          disabled={isSaving}
                        />
                      </TableCell>
                    )})}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
            <ScrollBar orientation="vertical" />
          </ScrollArea>
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row justify-end gap-3 pt-6">
          <Button onClick={handleSave} variant="default" disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {isEditMode ? 'Save & Update' : 'Save Entry'}
          </Button>
          <Button onClick={recalculateAllRows} variant="outline" title="Recalculate all rows" disabled={isSaving}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Recalculate
          </Button>
          <Button type="button" variant="outline" onClick={handleDownloadPdf} disabled={isSaving || !isEditMode}>
            <FileDown className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
          <Button onClick={exportToCSV} variant="outline" disabled={isSaving || !isEditMode}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default FieldBookTable;

    