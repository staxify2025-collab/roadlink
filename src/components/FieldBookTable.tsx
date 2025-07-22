
"use client";
import { useState, type ChangeEvent, type FC, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Download, RefreshCw, Save, Loader2, Edit } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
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
  { key: 'sta1', label: 'STA 1', editable: true, type: 'text', placeholder: 'e.g. 12+34' },
  { key: 'sta2', label: 'STA 2', editable: true, type: 'text', placeholder: 'e.g. 14+56' },
  { key: 'length', label: 'Length (ft)', editable: false, type: 'text' },
  { key: 'width', label: 'Width (ft)', editable: true, type: 'number' },
  { key: 'sy', label: 'SY', editable: false, type: 'text' },
  { key: 'ticket', label: 'TICKET #', editable: true, type: 'text' },
  { key: 'tons', label: 'TONS', editable: true, type: 'number' },
  { key: 'totalTons', label: 'TOTAL TONS', editable: true, type: 'number' },
  { key: 'lbs', label: 'LBS', editable: false, type: 'text' },
  { key: 'rate', label: 'RATE (lbs/SY)', editable: false, type: 'text' },
  { key: 'remarks', label: 'REMARKS', editable: true, type: 'text' },
];

const parseStaToFeet = (sta: string): number => {
  if (!sta || typeof sta !== 'string') return NaN;
  const cleanedSta = sta.replace(/\s*\+\s*/, ''); 
  const num = parseFloat(cleanedSta);
  return isNaN(num) ? NaN : num;
};

const calculateRowFields = (row: FieldBookRow): FieldBookRow => {
  const calculatedRow = { ...row };

  const sta1Feet = parseStaToFeet(row.sta1);
  const sta2Feet = parseStaToFeet(row.sta2);
  const widthFeet = parseFloat(row.width);
  const tonsValue = parseFloat(row.tons);

  let lengthNum = NaN;
  if (!isNaN(sta1Feet) && !isNaN(sta2Feet)) {
    lengthNum = Math.abs(sta2Feet - sta1Feet); 
    calculatedRow.length = lengthNum.toFixed(2);
  } else {
    calculatedRow.length = '';
  }

  let syNum = NaN;
  if (!isNaN(lengthNum) && !isNaN(widthFeet) && widthFeet > 0) {
    syNum = (lengthNum * widthFeet) / 9;
    calculatedRow.sy = syNum.toFixed(2);
  } else {
    calculatedRow.sy = '';
  }

  let lbsNum = NaN;
  if (!isNaN(tonsValue) && tonsValue > 0) {
    lbsNum = tonsValue * 2000;
    calculatedRow.lbs = lbsNum.toFixed(0);
  } else {
    calculatedRow.lbs = '';
  }

  if (!isNaN(lbsNum) && !isNaN(syNum) && syNum > 0) {
    const rateNum = lbsNum / syNum;
    calculatedRow.rate = rateNum.toFixed(2);
  } else {
    calculatedRow.rate = '';
  }
  return calculatedRow;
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
      setRows(mappedRows);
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
    
    const payload = { projectName, rows: nonEmptyRowsData, entryType: 'standard' as const };
    
    try {
        if (formId) {
            await updateFieldBookEntry(formId, payload, "fieldBookEntries");
            toast({ title: "Entry Updated!", description: "Field book has been successfully updated." });
        } else {
            const newId = await saveFieldBookEntry(payload, "fieldBookEntries");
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
        description: "All row calculations have been updated.",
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
  
  const cardTitle = isEditMode ? "Edit Field Book Entry" : "Field Book";
  const cardDescription = isEditMode ? `Editing entry ID: ${formId}.` : "Enter field data. Calculations are automatic. Click Save when done.";
  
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
                  {columns.map((col) => (
                    <TableHead key={col.key} className="min-w-[100px] px-2 text-center">{col.label}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, rowIndex) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium sticky left-0 bg-card z-10">{rowIndex + 1}</TableCell>
                    {columns.map((col) => (
                      <TableCell key={col.key} className="p-1">
                        <Input
                          type={col.type || "text"}
                          value={row[col.key as keyof Omit<FieldBookRow, 'id'>]}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id'>, e.target.value)
                          }
                          readOnly={!col.editable}
                          className={`w-full h-8 text-sm px-2 ${!col.editable ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : ''}`}
                          placeholder={col.placeholder || ''}
                          disabled={isSaving}
                        />
                      </TableCell>
                    ))}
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
