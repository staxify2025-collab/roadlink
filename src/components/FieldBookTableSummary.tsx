
"use client";
import { useState, type ChangeEvent, type FC, Fragment } from 'react';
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
    totalTons: '', // Will be used to store sum for display in 'tons' column on 5th row
    lbs: '',
    rate: '',
    remarks: '',
  }));

const dataColumns = [
  { key: 'sta1', label: 'STA 1', type: 'text', placeholder: 'e.g. 10+00 (Row 1/5)' },
  { key: 'sta2', label: 'STA 2', type: 'text', placeholder: 'e.g. 15+00 (Row 5/5)' },
  { key: 'length', label: 'Length (ft)', type: 'text' },
  { key: 'width', label: 'Width (ft)', type: 'number' },
  { key: 'sy', label: 'SY', type: 'text' },
  { key: 'ticket', label: 'TICKET #', type: 'text' },
  { key: 'tons', label: 'TONS', type: 'number' }, // Individual truck tons / Total on 5th row
  { key: 'lbs', label: 'LBS', type: 'text' },
  { key: 'rate', label: 'RATE (lbs/SY)', type: 'text' },
  { key: 'remarks', label: 'REMARKS', type: 'text' },
];

const parseStaToFeet = (sta: string): number => {
  if (!sta || typeof sta !== 'string') return NaN;
  const cleanedSta = sta.replace(/\s*\+\s*/, '');
  const num = parseFloat(cleanedSta);
  return isNaN(num) ? NaN : num;
};

const FieldBookTableSummary: FC = () => {
  const [rows, setRows] = useState<FieldBookRow[]>(generateInitialRows(70));
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const calculateAndUpdateBlockSummary = (currentRows: FieldBookRow[], blockStartIndex: number): FieldBookRow[] => {
    const mutableRows = [...currentRows];
    const blockEndIndex = blockStartIndex + 4;

    if (blockEndIndex >= mutableRows.length) return mutableRows; // Ensure block is within bounds

    const sta1InputRow = mutableRows[blockStartIndex];
    const sta2InputRow = mutableRows[blockEndIndex];

    const sta1Feet = parseStaToFeet(sta1InputRow.sta1);
    const sta2Feet = parseStaToFeet(sta2InputRow.sta2);
    const widthForSummaryFt = parseFloat(sta2InputRow.width);

    let lengthNum = NaN;
    if (!isNaN(sta1Feet) && !isNaN(sta2Feet)) {
      lengthNum = Math.abs(sta2Feet - sta1Feet);
      mutableRows[blockEndIndex].length = lengthNum.toFixed(2);
    } else {
      mutableRows[blockEndIndex].length = '';
    }

    let syNum = NaN;
    if (!isNaN(lengthNum) && !isNaN(widthForSummaryFt) && widthForSummaryFt > 0) {
      syNum = (lengthNum * widthForSummaryFt) / 9;
      mutableRows[blockEndIndex].sy = syNum.toFixed(2);
    } else {
      mutableRows[blockEndIndex].sy = '';
    }

    let sumTons = 0;
    for (let i = blockStartIndex; i <= blockEndIndex; i++) {
      sumTons += parseFloat(mutableRows[i].tons || '0');
    }
    // Store sum in 'totalTons' for clarity, but display it in the 'tons' field of the 5th row
    mutableRows[blockEndIndex].totalTons = sumTons.toFixed(2);


    let lbsNum = NaN;
    if (sumTons > 0) {
      lbsNum = sumTons * 2000;
      mutableRows[blockEndIndex].lbs = lbsNum.toFixed(0);
    } else {
      mutableRows[blockEndIndex].lbs = '';
    }

    if (!isNaN(lbsNum) && !isNaN(syNum) && syNum > 0) {
      const rateNum = lbsNum / syNum;
      mutableRows[blockEndIndex].rate = rateNum.toFixed(2);
    } else {
      mutableRows[blockEndIndex].rate = '';
    }

    // Clear specific calculated fields for rows 1-4 of the block
    for (let i = blockStartIndex; i < blockEndIndex; i++) {
      mutableRows[i].length = '';
      mutableRows[i].sy = '';
      mutableRows[i].lbs = '';
      mutableRows[i].rate = '';
      mutableRows[i].totalTons = ''; // Clear totalTons for non-summary rows
    }
    
    // Ensure STA1 from row 1 is shown (read-only) on row 5, STA2 from row 5 on row 1 (read-only for display convenience)
    // This is more for visual aid if desired, actual calculation uses correct sources.
    // For now, let's keep input fields clean and calculations direct.

    return mutableRows;
  };

  const handleInputChange = (rowIndex: number, field: keyof Omit<FieldBookRow, 'id' | 'totalTons'>, value: string) => {
    setRows(prevRows => {
      let newRows = [...prevRows];
      const updatedRow = { ...newRows[rowIndex], [field]: value };
      newRows[rowIndex] = updatedRow;

      const blockStartIndex = Math.floor(rowIndex / 5) * 5;
      newRows = calculateAndUpdateBlockSummary(newRows, blockStartIndex);
      return newRows;
    });
  };

  const recalculateAllDataRows = () => {
    setRows(prevRows => {
      let newRows = [...prevRows];
      for (let i = 0; i < newRows.length; i += 5) {
        newRows = calculateAndUpdateBlockSummary(newRows, i);
      }
      return newRows;
    });
    toast({
      title: "Recalculated",
      description: "All 5-ticket summaries have been updated.",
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

    const header = dataColumns.map(c => c.label).join(',') + '\n';
    const csvRowsData = dataRowsToExport.map((row, rowIndex) => {
        return dataColumns.map(col => {
            let cellValue = row[col.key as keyof FieldBookRow] || '';
            // For the 5th row's 'tons' column, use the 'totalTons' value if available
            if (col.key === 'tons' && (rowIndex + 1) % 5 === 0 && row.totalTons) {
                cellValue = row.totalTons;
            }
            return `"${(cellValue).toString().replace(/"/g, '""')}"`;
        }).join(',');
    }).join('\n');

    const csvString = header + csvRowsData;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', 'field_book_5ticket_summary_export.csv');
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast({
        title: "CSV Exported",
        description: "Field book 5-ticket summary data has been exported to CSV.",
      });
    }
  };


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex-grow">
            <CardTitle className="text-2xl font-semibold">Field Book (5-Ticket Summary)</CardTitle>
            <CardDescription>Enter data for 5-truck segments. Calculations appear on the 5th row of each block.</CardDescription>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={recalculateAllDataRows} variant="outline" size="sm" title="Recalculate all summaries" disabled={isSaving}>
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
                </>
              ) : (
                <>
                  <Save className="mr-0 sm:mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">Save to Cloud</span>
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
                const isFirstInBlock = rowIndex % 5 === 0;
                const isLastInBlock = rowIndex % 5 === 4;
                const rowClass = isLastInBlock ? "bg-accent/20 hover:bg-accent/30" : "";

                return (
                  <TableRow key={row.id} className={rowClass}>
                    <TableCell className={`font-medium sticky left-0 z-10 ${isLastInBlock ? 'bg-accent/20' : 'bg-card'}`}>{rowIndex + 1}</TableCell>
                    {dataColumns.map((col) => {
                      let isReadOnly = false;
                      let cellValue = row[col.key as keyof FieldBookRow];

                      if (col.key === 'sta1') isReadOnly = !isFirstInBlock;
                      if (col.key === 'sta2') isReadOnly = !isLastInBlock;
                      if (['length', 'sy', 'lbs', 'rate'].includes(col.key)) {
                        isReadOnly = true; // These are always calculated
                        if (!isLastInBlock) cellValue = ''; // Only show on 5th row
                      }
                      
                      // For the 5th row, the 'tons' column should display totalTons
                      if (col.key === 'tons' && isLastInBlock) {
                        cellValue = row.totalTons || row.tons; // Display sum, allow input if sum is 0
                        // If we want tons on 5th row to be purely display of sum:
                        // isReadOnly = true; cellValue = row.totalTons || '';
                        // Current setup allows inputting 5th truck tons, then sum is displayed in totalTons and used for LBS/Rate
                        // For the 'tons' cell on 5th row to show the sum:
                        cellValue = row.totalTons ? row.totalTons : (isLastInBlock ? '0.00' : row.tons);
                        if(isLastInBlock) isReadOnly = true; // Make total tons display only
                      }


                      return (
                        <TableCell key={col.key} className="p-1">
                          <Input
                            type={col.type || "text"}
                            value={cellValue}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id' | 'totalTons'>, e.target.value)
                            }
                            readOnly={isReadOnly}
                            className={`w-full h-8 text-sm px-2 ${isReadOnly ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : ''} ${isLastInBlock && ['length', 'sy', 'lbs', 'rate', 'tons'].includes(col.key) ? 'font-semibold' : ''}`}
                            placeholder={isReadOnly ? '' : col.placeholder || ''}
                            disabled={isSaving}
                          />
                        </TableCell>
                      );
                    })}
                  </TableRow>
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

    