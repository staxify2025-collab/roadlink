
"use client";
import { useState, type ChangeEvent, type FC, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Download, RefreshCw, Save, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { saveFieldBookEntry } from '@/services/firestoreService';
import type { FieldBookRow } from '@/types/forms';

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
    totalTons: '', // This field seems like a running total, might need separate handling
    lbs: '',
    rate: '',
    remarks: '',
  }));


const columns = [
  { key: 'sta1', label: 'STA 1', input: true },
  { key: 'sta2', label: 'STA 2', input: true },
  { key: 'length', label: 'Length (ft)', input: false },
  { key: 'width', label: 'Width (ft)', input: true },
  { key: 'sy', label: 'SY', input: false },
  { key: 'ticket', label: 'TICKET #', input: true },
  { key: 'tons', label: 'TONS', input: true },
  { key: 'totalTons', label: 'TOTAL TONS', input: true },
  { key: 'lbs', label: 'LBS', input: false },
  { key: 'rate', label: 'RATE (lbs/SY)', input: false },
  { key: 'remarks', label: 'REMARKS', input: true },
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


const FieldBookTable: FC = () => {
  const [rows, setRows] = useState<FieldBookRow[]>(generateInitialRows(70));
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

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
  };

  const handleSaveToCloud = async () => {
    setIsSaving(true);
    const nonEmptyRows = rows.filter(row => 
        row.sta1.trim() !== '' || row.sta2.trim() !== '' || row.width.trim() !== '' || row.tons.trim() !== ''
    );

    if (nonEmptyRows.length === 0) {
        toast({
            variant: "destructive",
            title: "No Data",
            description: "Cannot save an empty field book. Please enter some data.",
        });
        setIsSaving(false);
        return;
    }

    try {
        // For simplicity, we are saving all rows as one entry. 
        // A remark could be added for this entry, e.g., from a new input field.
        const docId = await saveFieldBookEntry(nonEmptyRows, "Daily Field Book Entry");
        toast({
            title: "Field Book Saved",
            description: `Successfully saved field book entry with ID: ${docId}.`,
        });
    } catch (error) {
        console.error("Failed to save field book:", error);
        toast({
            variant: "destructive",
            title: "Save Failed",
            description: error instanceof Error ? error.message : "Could not save the field book.",
        });
    } finally {
        setIsSaving(false);
    }
  };

  const exportToCSV = () => {
    const header = columns.map(c => c.label).join(',') + '\n';
    const csvRows = rows.map(row => 
      columns.map(col => `"${(row[col.key as keyof FieldBookRow] || '').toString().replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    
    const csvString = header + csvRows;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'field_book_export.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex-grow">
            <CardTitle className="text-2xl font-semibold">Field Book</CardTitle>
            <CardDescription>Enter field data. Calculations for Length, SY, LBS, and Rate are automatic.</CardDescription>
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
              {isSaving ? <Loader2 className="mr-0 sm:mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-0 sm:mr-2 h-4 w-4" />}
              <span className="hidden sm:inline">{isSaving ? 'Saving...' : 'Save to Cloud'}</span>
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
                        type={ (col.key === 'width' || col.key === 'tons' || col.key === 'totalTons') ? "number" : "text"}
                        value={row[col.key as keyof Omit<FieldBookRow, 'id'>]}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id'>, e.target.value)
                        }
                        readOnly={!col.input || isSaving}
                        className={`w-full h-8 text-sm px-2 ${!col.input ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : ''}`}
                        placeholder={col.key === 'sta1' || col.key === 'sta2' ? 'e.g. 12+34' : ''}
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
