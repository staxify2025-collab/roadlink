
"use client";
import { useState, type ChangeEvent, type FC, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Download, RefreshCw, Save, Loader2, Edit } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { saveFieldBookEntry, updateFieldBookEntry } from '@/services/firestoreService';
import type { FieldBookRow, FieldBookEntryDocument } from '@/types/forms';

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
  { key: 'sta1', label: 'STA 1', input: true, type: 'text', placeholder: 'e.g. 12+34' },
  { key: 'sta2', label: 'STA 2', input: true, type: 'text', placeholder: 'e.g. 14+56' },
  { key: 'length', label: 'Length (ft)', input: false, type: 'text' },
  { key: 'width', label: 'Width (ft)', input: true, type: 'number' },
  { key: 'sy', label: 'SY', input: false, type: 'text' },
  { key: 'ticket', label: 'TICKET #', input: true, type: 'text' },
  { key: 'tons', label: 'TONS', input: true, type: 'number' },
  { key: 'totalTons', label: 'TOTAL TONS', input: true, type: 'number' },
  { key: 'lbs', label: 'LBS', input: false, type: 'text' },
  { key: 'rate', label: 'RATE (lbs/SY)', input: false, type: 'text' },
  { key: 'remarks', label: 'REMARKS', input: true, type: 'text' },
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

const FieldBookTable: FC<FieldBookTableProps> = ({ initialData = null, formId = null }) => {
  const [rows, setRows] = useState<FieldBookRow[]>(generateInitialRows(70));
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (initialData && initialData.rows && formId) {
        const mappedRows = initialData.rows.map((row, index) => ({
            ...generateInitialRows(1)[0], // Start with default structure for safety
            ...row,
            id: index 
        }));
      setRows(mappedRows.length > 0 ? mappedRows : generateInitialRows(70));
    } else {
      setRows(generateInitialRows(70));
    }
  }, [initialData, formId]);


  const handleInputChange = (index: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      const currentRow = { ...newRows[index], [field]: value };
      if (['sta1', 'sta2', 'width', 'tons'].includes(field)) {
        newRows[index] = calculateRowFields(currentRow);
      } else {
        newRows[index] = currentRow;
      }
      return newRows;
    });
  };
  
  const recalculateAllRows = () => {
    setRows(prevRows => prevRows.map(row => calculateRowFields(row)));
     toast({
        title: "Recalculated",
        description: "All row calculations have been updated.",
    });
  };

  const handleSaveToCloud = async () => {
    setIsSaving(true);
    const nonEmptyRowsData = rows.filter(row => 
        Object.values(row).some(val => typeof val === 'string' && val.trim() !== '')
    ).map(({id, ...rest}) => rest); // Remove client-side id before saving

    if (nonEmptyRowsData.length === 0) {
        toast({
            variant: "destructive",
            title: "No Data",
            description: "Cannot save an empty field book to the cloud.",
        });
        setIsSaving(false);
        return;
    }

    try {
      if (formId && initialData) {
        await updateFieldBookEntry(formId, { rows: nonEmptyRowsData, entryType: 'standard' }, "fieldBookEntries");
        toast({
          title: "Field Book Updated",
          description: `Entry ID: ${formId} updated in cloud successfully.`,
        });
      } else {
        const entryId = await saveFieldBookEntry({ rows: nonEmptyRowsData, entryType: 'standard' }, "fieldBookEntries");
        toast({
          title: "Field Book Saved",
          description: `New entry (ID: ${entryId}) saved to cloud successfully.`,
        });
      }
    } catch (error) {
      console.error("Failed to save/update field book:", error);
      toast({
        variant: "destructive",
        title: formId ? "Update Failed" : "Save Failed",
        description: `Could not ${formId ? 'update' : 'save'} field book to cloud. Check console.`,
      });
    } finally {
      setIsSaving(false);
    }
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
  
  const isEditMode = !!(formId && initialData);
  const cardTitle = isEditMode ? "Edit Field Book Entry" : "Field Book";
  const cardDescription = isEditMode ? `Editing entry ID: ${formId}.` : "Enter field data. Calculations are automatic. Save to cloud or export CSV.";
  const saveButtonText = isEditMode ? "Update in Cloud" : "Save to Cloud";
  const saveButtonIcon = isEditMode ? <Edit className="mr-0 sm:mr-2 h-4 w-4" /> : <Save className="mr-0 sm:mr-2 h-4 w-4" />;


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex-grow">
            <CardTitle className="text-2xl font-semibold">{cardTitle}</CardTitle>
            <CardDescription>{cardDescription}</CardDescription>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={recalculateAllRows} variant="outline" size="sm" title="Recalculate all rows" disabled={isSaving}>
              <RefreshCw className="mr-0 sm:mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Recalculate</span>
            </Button>
            <Button onClick={exportToCSV} variant="outline" size="sm" disabled={isSaving}>
              <Download className="mr-0 sm:mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </Button>
            <Button onClick={handleSaveToCloud} variant="default" size="sm" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-0 sm:mr-2 h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline">Saving...</span>
                  <span className="sm:hidden">Saving...</span>
                </>
              ) : (
                <>
                  {saveButtonIcon}
                  <span className="hidden sm:inline">{saveButtonText}</span>
                  <span className="sm:hidden">{isEditMode ? "Update" : "Save"}</span>
                </>
              )}
            </Button>
          </div>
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
                        readOnly={!col.input}
                        className={`w-full h-8 text-sm px-2 ${!col.input ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : ''}`}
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
    </Card>
  );
};

export default FieldBookTable;

    