
"use client";
import { useState, type ChangeEvent, type FC, Fragment } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Download, RefreshCw, Save, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { saveFieldBookEntry } from '@/services/firestoreService'; // Will modify to specify collection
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
    totalTons: '', // Not actively used for input in this version, but part of the type
    lbs: '',
    rate: '',
    remarks: '',
  }));

// Columns for data entry rows
const dataColumns = [
  { key: 'sta1', label: 'STA 1', input: true, type: 'text', placeholder: 'e.g. 12+34' },
  { key: 'sta2', label: 'STA 2', input: true, type: 'text', placeholder: 'e.g. 14+56' },
  { key: 'length', label: 'Length (ft)', input: false, type: 'text' },
  { key: 'width', label: 'Width (ft)', input: true, type: 'number' },
  { key: 'sy', label: 'SY', input: false, type: 'text' },
  { key: 'ticket', label: 'TICKET #', input: true, type: 'text' },
  { key: 'tons', label: 'TONS', input: true, type: 'number' }, // For this ticket
  { key: 'lbs', label: 'LBS', input: false, type: 'text' }, // For this ticket
  { key: 'rate', label: 'RATE (lbs/SY)', input: false, type: 'text' }, // For this ticket
  { key: 'remarks', label: 'REMARKS', input: true, type: 'text' },
];

const parseStaToFeet = (sta: string): number => {
  if (!sta || typeof sta !== 'string') return NaN;
  const cleanedSta = sta.replace(/\s*\+\s*/, '');
  const num = parseFloat(cleanedSta);
  return isNaN(num) ? NaN : num;
};

const calculateIndividualRowFields = (row: FieldBookRow): FieldBookRow => {
  const calculatedRow = { ...row };

  const sta1Feet = parseStaToFeet(row.sta1);
  const sta2Feet = parseStaToFeet(row.sta2);
  const widthFeet = parseFloat(row.width);
  const tonsValue = parseFloat(row.tons); // Per-ticket tons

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
  // totalTons is not calculated for individual rows here, it's for group summary.
  calculatedRow.totalTons = ''; // Clear it for data rows if it exists on type
  return calculatedRow;
};

const calculateGroupSummary = (groupRows: FieldBookRow[]): Partial<FieldBookRow> => {
  let sumLength = 0;
  let sumSy = 0;
  let sumTons = 0;
  let sumLbs = 0;

  groupRows.forEach(row => {
    sumLength += parseFloat(row.length) || 0;
    sumSy += parseFloat(row.sy) || 0;
    sumTons += parseFloat(row.tons) || 0;
    sumLbs += parseFloat(row.lbs) || 0;
  });

  const groupRate = sumSy > 0 ? (sumLbs / sumSy).toFixed(2) : '';

  return {
    sta1: '5-TRUCK TOTAL:',
    sta2: '',
    length: sumLength.toFixed(2), // Linear Feet for group
    width: '', // Not applicable for sum
    sy: sumSy.toFixed(2),       // Square Yardage for group
    ticket: '',
    tons: sumTons.toFixed(2),   // Total Tonnage for group
    lbs: sumLbs.toFixed(0),     // Total LBS for group
    rate: groupRate,            // Overall Rate for group
    remarks: '',
  };
};


const FieldBookTableSummary: FC = () => {
  const [rows, setRows] = useState<FieldBookRow[]>(generateInitialRows(70));
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleInputChange = (index: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      const currentRow = { ...newRows[index], [field]: value };
      if (['sta1', 'sta2', 'width', 'tons'].includes(field)) {
        newRows[index] = calculateIndividualRowFields(currentRow);
      } else {
        newRows[index] = currentRow;
      }
      return newRows;
    });
  };
  
  const recalculateAllDataRows = () => {
    setRows(prevRows => prevRows.map(row => calculateIndividualRowFields(row)));
     toast({
        title: "Recalculated",
        description: "All data row calculations have been updated.",
    });
  };

  const handleSaveToCloud = async () => {
    setIsSaving(true);
    const nonEmptyRows = rows.filter(row => 
        Object.values(row).some(val => typeof val === 'string' && val.trim() !== '' && val !== '0.00' && val !== '0')
    );

    if (nonEmptyRows.length === 0) {
        toast({
            variant: "destructive",
            title: "No Data",
            description: "Cannot save an empty field book to the cloud.",
        });
        setIsSaving(false);
        return;
    }

    try {
      // Save to a new collection "fieldBookSummaryEntries"
      const entryId = await saveFieldBookEntry({ rows: nonEmptyRows }, "fieldBookSummaryEntries");
      toast({
        title: "Field Book Summary Saved",
        description: `Entry ID: ${entryId} saved to cloud successfully.`,
      });
    } catch (error) {
      console.error("Failed to save field book summary:", error);
      toast({
        variant: "destructive",
        title: "Save Failed",
        description: "Could not save field book summary to cloud. Check console for details.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const exportToCSV = () => {
    const dataRowsToExport = rows.filter(row => 
        Object.values(row).some(val => typeof val === 'string' && val.trim() !== '' && val !== '0.00' && val !== '0')
    );

    if (dataRowsToExport.length === 0) {
        toast({
            variant: "destructive",
            title: "No Data",
            description: "Cannot export an empty field book. Please enter some data.",
        });
        return;
    }
    
    let csvString = '';
    const header = dataColumns.map(c => c.label).join(',') + '\n';
    csvString += header;

    dataRowsToExport.forEach((row, index) => {
      // Add data row
      csvString += dataColumns.map(col => `"${(row[col.key as keyof FieldBookRow] || '').toString().replace(/"/g, '""')}"`).join(',') + '\n';

      // Add summary row after every 5 data rows
      if ((index + 1) % 5 === 0) {
        const group = dataRowsToExport.slice(Math.max(0, index - 4), index + 1);
        const summary = calculateGroupSummary(group);
        csvString += dataColumns.map(col => {
            const key = col.key as keyof FieldBookRow;
            if (key === 'sta1') return `"${summary.sta1 || ''}"`; // Label for summary
            return `"${(summary[key] || '').toString().replace(/"/g, '""')}"`;
        }).join(',') + '\n';
      }
    });
    
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'field_book_summary_export.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast({
        title: "CSV Exported",
        description: "Field book summary data has been exported to CSV.",
      });
    }
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex-grow">
            <CardTitle className="text-2xl font-semibold">Field Book (5-Ticket Summary)</CardTitle>
            <CardDescription>Enter field data. Summaries calculated every 5 tickets. Save or export.</CardDescription>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={recalculateAllDataRows} variant="outline" size="sm" title="Recalculate all data rows" disabled={isSaving}>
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
                  <Save className="mr-0 sm:mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">Save to Cloud</span>
                  <span className="sm:hidden">Save</span>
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
                {dataColumns.map((col) => (
                  <TableHead key={col.key} className="min-w-[100px] px-2 text-center">{col.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, rowIndex) => {
                const isSummaryRowTime = (rowIndex + 1) % 5 === 0;
                let summaryRowData: Partial<FieldBookRow> | null = null;
                if (isSummaryRowTime) {
                  const group = rows.slice(rowIndex - 4, rowIndex + 1);
                  summaryRowData = calculateGroupSummary(group);
                }

                return (
                  <Fragment key={row.id}>
                    {/* Data Row */}
                    <TableRow>
                      <TableCell className="font-medium sticky left-0 bg-card z-10">{rowIndex + 1}</TableCell>
                      {dataColumns.map((col) => (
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

                    {/* Summary Row */}
                    {summaryRowData && (
                      <TableRow className="bg-accent/30 font-semibold">
                        <TableCell className="sticky left-0 bg-accent/30 z-10 text-center" colSpan={1}>SUM</TableCell>
                        {dataColumns.map((col) => (
                          <TableCell key={`summary-${col.key}-${rowIndex}`} className="p-1">
                            <Input
                              type={col.type || "text"}
                              value={summaryRowData![col.key as keyof FieldBookRow] || ''}
                              readOnly
                              className="w-full h-8 text-sm px-2 bg-muted/50 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0 font-medium"
                              disabled={isSaving}
                            />
                          </TableCell>
                        ))}
                      </TableRow>
                    )}
                  </Fragment>
                );
              })}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
          <ScrollBar orientation="vertical" />
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

export default FieldBookTableSummary;

    