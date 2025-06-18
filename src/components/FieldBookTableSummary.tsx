
"use client";
import { useState, type ChangeEvent, type FC } from 'react';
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
    totalTons: '',
    lbs: '',
    rate: '',
    remarks: '',
  }));

const dataColumns = [
  { key: 'sta1', label: 'STA 1', type: 'text', placeholder: 'e.g. 10+00' },
  { key: 'sta2', label: 'STA 2', type: 'text', placeholder: 'e.g. 15+00' },
  { key: 'length', label: 'Length (ft)', type: 'text' }, // Calculated per row / summed on 5th
  { key: 'width', label: 'Width (ft)', type: 'number' },
  { key: 'sy', label: 'SY', type: 'text' }, // Calculated per row / summed on 5th
  { key: 'ticket', label: 'TICKET #', type: 'text' },
  { key: 'tons', label: 'TONS', type: 'number' }, // Individual truck tons
  { key: 'totalTons', label: 'TOTAL TONS', type: 'text'}, // Sum for block on 5th row
  { key: 'lbs', label: 'LBS', type: 'text' }, // Calculated per row / for block on 5th
  { key: 'rate', label: 'RATE (lbs/SY)', type: 'text' }, // Calculated per row / for block on 5th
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

  const calculateIndividualRow = (row: FieldBookRow): FieldBookRow => {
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


  const calculateAndUpdateBlockSummary = (currentRows: FieldBookRow[], blockStartIndex: number): FieldBookRow[] => {
    const mutableRows = [...currentRows];
    const blockEndIndex = Math.min(blockStartIndex + 4, mutableRows.length - 1); // Ensure not out of bounds
    const summaryRowIndex = blockEndIndex;

    // Ensure all rows in the block have their individual calculations up-to-date
    for (let i = blockStartIndex; i <= blockEndIndex; i++) {
      if(mutableRows[i]) { // Check if row exists
        mutableRows[i] = calculateIndividualRow(mutableRows[i]);
      }
    }
    
    const summaryRow = mutableRows[summaryRowIndex];
    if (!summaryRow) return mutableRows;


    // Copy STA 1 from the first row of the block to the summary row (5th row) for context
    if (mutableRows[blockStartIndex]) {
      summaryRow.sta1 = mutableRows[blockStartIndex].sta1; // This is for display on summary row
    }


    let blockTotalLength = 0;
    let blockTotalTons = 0;

    for (let i = blockStartIndex; i <= blockEndIndex; i++) {
      const currentRow = mutableRows[i];
      if(currentRow){
        blockTotalLength += parseFloat(currentRow.length || '0');
        blockTotalTons += parseFloat(currentRow.tons || '0');
      }
    }
    
    summaryRow.length = blockTotalLength > 0 ? blockTotalLength.toFixed(2) : ''; // Total length for the block
    summaryRow.totalTons = blockTotalTons > 0 ? blockTotalTons.toFixed(2) : '';

    const summaryWidthFt = parseFloat(summaryRow.width); // Width for summary SY is taken from 5th row's width input
    let blockTotalSY = NaN;
    if (blockTotalLength > 0 && !isNaN(summaryWidthFt) && summaryWidthFt > 0) {
      blockTotalSY = (blockTotalLength * summaryWidthFt) / 9;
      summaryRow.sy = blockTotalSY.toFixed(2);
    } else {
      summaryRow.sy = '';
    }

    let blockTotalLbs = NaN;
    if (blockTotalTons > 0) {
      blockTotalLbs = blockTotalTons * 2000;
      summaryRow.lbs = blockTotalLbs.toFixed(0);
    } else {
      summaryRow.lbs = '';
    }

    if (!isNaN(blockTotalLbs) && !isNaN(blockTotalSY) && blockTotalSY > 0) {
      const blockRate = blockTotalLbs / blockTotalSY;
      summaryRow.rate = blockRate.toFixed(2);
    } else {
      summaryRow.rate = '';
    }
    
    // Clear summary-like fields for non-summary rows in the block if they were not individually calculated
    for (let i = blockStartIndex; i < summaryRowIndex; i++) {
        if(mutableRows[i]) {
             // mutableRows[i] already has its individual calculations from calculateIndividualRow
             // We just need to ensure totalTons is blank for them
            mutableRows[i].totalTons = '';
        }
    }


    return mutableRows;
  };

  const handleInputChange = (rowIndex: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    setRows(prevRows => {
      let newRows = [...prevRows];
      if (!newRows[rowIndex]) return prevRows; // Should not happen

      const updatedRowPartial = { ...newRows[rowIndex], [field]: value };
      newRows[rowIndex] = calculateIndividualRow(updatedRowPartial); // First, calculate for the row that changed

      const blockStartIndex = Math.floor(rowIndex / 5) * 5;
      newRows = calculateAndUpdateBlockSummary(newRows, blockStartIndex); // Then, recalculate the whole block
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
      description: "All 5-ticket summaries and individual row calculations have been updated.",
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
    const csvRowsData = dataRowsToExport.map((row) => {
        return dataColumns.map(col => {
            let cellValue = row[col.key as keyof FieldBookRow] || '';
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
            <CardDescription>
              Enter data for segments. Rows 1-4 calculate individually if STA1/STA2 provided.
              Row 5 of each block summarizes the 5-truck segment.
            </CardDescription>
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
                const isSummaryRowInBlock = rowIndex % 5 === 4;
                const rowClass = isSummaryRowInBlock ? "bg-accent/20 hover:bg-accent/30" : "";
                const isFirstRowInBlock = rowIndex % 5 === 0;

                return (
                  <TableRow key={row.id} className={rowClass}>
                    <TableCell className={`font-medium sticky left-0 z-10 ${isSummaryRowInBlock ? 'bg-accent/20' : 'bg-card'}`}>{rowIndex + 1}</TableCell>
                    {dataColumns.map((col) => {
                      let isReadOnly = false;
                      let cellValue = row[col.key as keyof FieldBookRow];
                      let placeholder = col.placeholder || '';

                      // Determine read-only status
                      if (['length', 'sy', 'lbs', 'rate', 'totalTons'].includes(col.key)) {
                        isReadOnly = true; // These are always calculated
                      }
                      if (isSummaryRowInBlock && col.key === 'sta1') {
                         isReadOnly = true; // STA1 on summary row is copied from block's first row
                      }


                      if (col.key === 'totalTons' && !isSummaryRowInBlock) {
                        cellValue = ''; // Only show totalTons on summary row
                      }
                      
                      // Adjust placeholders for context
                      if (isFirstRowInBlock && col.key === 'sta1') placeholder = 'Start 5-truck segment';
                      if (isSummaryRowInBlock && col.key === 'sta2') placeholder = 'End 5-truck segment';


                      return (
                        <TableCell key={col.key} className="p-1">
                          <Input
                            type={col.type || "text"}
                            value={cellValue}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id'>, e.target.value)
                            }
                            readOnly={isReadOnly}
                            className={`w-full h-8 text-sm px-2 ${isReadOnly ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : ''} ${(isSummaryRowInBlock && ['length', 'sy', 'totalTons', 'lbs', 'rate'].includes(col.key)) ? 'font-semibold' : ''}`}
                            placeholder={isReadOnly ? '' : placeholder}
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
    
    
