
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
  { key: 'sta1', label: 'STA 1', type: 'text', placeholder: '' },
  { key: 'sta2', label: 'STA 2', type: 'text', placeholder: '' },
  { key: 'length', label: 'Length (ft)', type: 'number', input: true },
  { key: 'width', label: 'Width (ft)', type: 'number', input: true },
  { key: 'sy', label: 'SY', type: 'number', input: true },
  { key: 'ticket', label: 'TICKET #', type: 'text', input: true },
  { key: 'tons', label: 'TONS', type: 'number', input: true },
  { key: 'totalTons', label: 'TOTAL TONS', type: 'text', input: false}, // Display only on 5th row, calculated
  { key: 'lbs', label: 'LBS', type: 'text', input: false },
  { key: 'rate', label: 'RATE (lbs/SY)', type: 'text', input: false },
  { key: 'remarks', label: 'REMARKS', type: 'text', input: true },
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

  const calculateIndividualRow = (row: FieldBookRow, triggerField?: keyof FieldBookRow): FieldBookRow => {
    const calculatedRow = { ...row };

    const sta1Feet = parseStaToFeet(row.sta1);
    const sta2Feet = parseStaToFeet(row.sta2);
    const widthFeet = parseFloat(row.width);
    
    // Auto-calculate Length if STA1/STA2 changed or if Length isn't manually set and STAs are valid
    // If user manually edits length, that value should persist unless STAs change
    if (['sta1', 'sta2'].includes(triggerField || '') || (triggerField !== 'length' && !isNaN(sta1Feet) && !isNaN(sta2Feet))) {
      const lengthNum = Math.abs(sta2Feet - sta1Feet);
      calculatedRow.length = lengthNum > 0 ? lengthNum.toFixed(2) : '';
    }

    const lengthValue = parseFloat(calculatedRow.length); // Use current length (auto or manual)

    // Auto-calculate SY if width/length changed or if SY isn't manually set and length/width are valid
    // If user manually edits SY, that value should persist unless Length/Width change
    if (['width', 'length', 'sta1', 'sta2'].includes(triggerField || '') || (triggerField !== 'sy' && !isNaN(lengthValue) && !isNaN(widthFeet) && widthFeet > 0)) {
      const syNum = (lengthValue * widthFeet) / 9;
      calculatedRow.sy = syNum > 0 ? syNum.toFixed(2) : '';
    }

    const syValue = parseFloat(calculatedRow.sy); // Use current SY (auto or manual)
    const tonsValue = parseFloat(row.tons);

    let lbsNum = NaN;
    if (!isNaN(tonsValue) && tonsValue > 0) {
      lbsNum = tonsValue * 2000;
      calculatedRow.lbs = lbsNum.toFixed(0);
    } else {
      calculatedRow.lbs = '';
    }

    if (!isNaN(lbsNum) && !isNaN(syValue) && syValue > 0) {
      const rateNum = lbsNum / syValue;
      calculatedRow.rate = rateNum.toFixed(2);
    } else {
      calculatedRow.rate = '';
    }
    return calculatedRow;
  };


  const calculateAndUpdateBlockSummary = (currentRows: FieldBookRow[], blockStartIndex: number): FieldBookRow[] => {
    const mutableRows = [...currentRows];
    const blockEndIndex = Math.min(blockStartIndex + 4, mutableRows.length - 1);
    const summaryRowIndex = blockEndIndex;
    
    const summaryRow = mutableRows[summaryRowIndex];
    if (!summaryRow) return mutableRows;

    // Ensure all rows in the block have their individual LBS/RATE calculations up-to-date
    // This will use their current length/sy (auto-calculated or manual)
    for (let i = blockStartIndex; i <= blockEndIndex; i++) {
      if(mutableRows[i]) {
         // Pass a generic trigger or undefined, as we want to ensure LBS/Rate are based on current length/sy
        mutableRows[i] = calculateIndividualRow(mutableRows[i]);
      }
    }
    
    if (mutableRows[blockStartIndex]) {
      summaryRow.sta1 = mutableRows[blockStartIndex].sta1; // Copy STA1 from block's first row
    }
    // STA2 for summary row is user input

    let blockTotalLength = 0;
    let blockTotalSY = 0;
    let blockTotalTons = 0;

    for (let i = blockStartIndex; i <= blockEndIndex; i++) {
      const currentRow = mutableRows[i];
      if(currentRow){
        blockTotalLength += parseFloat(currentRow.length || '0'); // Sum current lengths
        blockTotalSY += parseFloat(currentRow.sy || '0'); // Sum current SYs
        blockTotalTons += parseFloat(currentRow.tons || '0');
      }
    }
    
    summaryRow.length = blockTotalLength > 0 ? blockTotalLength.toFixed(2) : '';
    summaryRow.sy = blockTotalSY > 0 ? blockTotalSY.toFixed(2) : '';
    summaryRow.totalTons = blockTotalTons > 0 ? blockTotalTons.toFixed(2) : '';

    let blockTotalLbs = NaN;
    if (blockTotalTons > 0) {
      blockTotalLbs = blockTotalTons * 2000;
      summaryRow.lbs = blockTotalLbs.toFixed(0);
    } else {
      summaryRow.lbs = '';
    }

    if (!isNaN(blockTotalLbs) && blockTotalSY > 0) {
      const blockRate = blockTotalLbs / blockTotalSY;
      summaryRow.rate = blockRate.toFixed(2);
    } else {
      summaryRow.rate = '';
    }
    
    // Clear totalTons for non-summary rows within the block
    for (let i = blockStartIndex; i < summaryRowIndex; i++) {
        if(mutableRows[i]) {
            mutableRows[i].totalTons = ''; 
        }
    }

    return mutableRows;
  };

  const handleInputChange = (rowIndex: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    setRows(prevRows => {
      let newRows = [...prevRows];
      if (!newRows[rowIndex]) return prevRows;

      const updatedRowPartial = { ...newRows[rowIndex], [field]: value };
      // Recalculate the individual row, passing the field that triggered the change
      newRows[rowIndex] = calculateIndividualRow(updatedRowPartial, field); 

      const blockStartIndex = Math.floor(rowIndex / 5) * 5;
      newRows = calculateAndUpdateBlockSummary(newRows, blockStartIndex);
      return newRows;
    });
  };

  const recalculateAllDataRows = () => {
    setRows(prevRows => {
      let newRows = [...prevRows];
      for (let i = 0; i < newRows.length; i++) {
        // Recalculate each individual row first (important if global recalc should refresh everything)
        newRows[i] = calculateIndividualRow(newRows[i]);
      }
      for (let i = 0; i < newRows.length; i += 5) {
        // Then recalculate block summaries based on potentially updated individual rows
        newRows = calculateAndUpdateBlockSummary(newRows, i);
      }
      return newRows;
    });
    toast({
      title: "Recalculated",
      description: "All calculations have been updated.",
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
            // For summary rows, ensure totalTons is correctly picked for its column
            if ((row.id + 1) % 5 === 0 && col.key === 'totalTons') {
                 cellValue = row.totalTons || '';
            } else if (col.key === 'totalTons') { // Non-summary rows should have blank totalTons for this column
                 cellValue = '';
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
            <CardDescription>
              Enter data. Length/SY auto-calculate from STA/Width but can be overridden. Every 5th row summarizes.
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
                      let isReadOnlyForCell = !col.input; // Default based on column config
                      let cellValue = row[col.key as keyof FieldBookRow];
                      let currentPlaceholder = col.placeholder || '';

                      if (isFirstRowInBlock && col.key === 'sta1') currentPlaceholder = 'Start 5-truck segment';
                      if (isSummaryRowInBlock && col.key === 'sta2') currentPlaceholder = 'End 5-truck segment';


                      // Summary row specific read-only logic
                      if (isSummaryRowInBlock) {
                        if (col.key === 'sta1' || col.key === 'totalTons' || col.key === 'lbs' || col.key === 'rate') {
                           isReadOnlyForCell = true;
                        }
                         // For summary row, Length and SY display sums and are read-only
                        if (col.key === 'length' || col.key === 'sy') {
                           isReadOnlyForCell = true;
                        }
                      }
                      
                      // TotalTons column is only displayed on summary row, blank otherwise (and always read-only from input perspective)
                      if (col.key === 'totalTons') {
                         isReadOnlyForCell = true; // TotalTons column is always display-only.
                        if (!isSummaryRowInBlock) {
                           cellValue = ''; 
                        }
                      }
                      
                      // LBS and RATE columns are always calculated, hence read-only for direct input
                      if (col.key === 'lbs' || col.key === 'rate') {
                          isReadOnlyForCell = true;
                      }
                      
                      return (
                        <TableCell key={col.key} className="p-1">
                          <Input
                            type={col.type || "text"}
                            value={cellValue}
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id'>, e.target.value)
                            }
                            readOnly={isReadOnlyForCell}
                            className={`w-full h-8 text-sm px-2 ${isReadOnlyForCell ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : ''} ${(isSummaryRowInBlock && ['length', 'sy', 'totalTons', 'lbs', 'rate'].includes(col.key)) ? 'font-semibold' : ''}`}
                            placeholder={isReadOnlyForCell ? '' : currentPlaceholder}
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
    
    
