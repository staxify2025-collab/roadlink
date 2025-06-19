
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
  { key: 'sta1', label: 'STA 1', type: 'text', placeholder: '', input: true },
  { key: 'sta2', label: 'STA 2', type: 'text', placeholder: '', input: true },
  { key: 'length', label: 'Length (ft)', type: 'number', placeholder: '', input: true },
  { key: 'width', label: 'Width (ft)', type: 'number', placeholder: '', input: true },
  { key: 'sy', label: 'SY', type: 'number', placeholder: '', input: true },
  { key: 'ticket', label: 'TICKET #', type: 'text', placeholder: '', input: true },
  { key: 'tons', label: 'TONS', type: 'number', placeholder: '', input: true },
  { key: 'totalTons', label: 'TOTAL TONS', type: 'text', placeholder: '', input: true}, // Sum for the block, on 5th row
  { key: 'lbs', label: 'LBS', type: 'text', placeholder: '', input: true },
  { key: 'rate', label: 'RATE (lbs/SY)', type: 'text', placeholder: '', input: true },
  { key: 'remarks', label: 'REMARKS', type: 'text', placeholder: '', input: true },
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

    // Length calculation: Triggered by sta1/sta2 changes, or if length is empty but stations are valid.
    // User can manually override 'length'.
    if (['sta1', 'sta2'].includes(triggerField || '') || 
        ((calculatedRow.sta1 || calculatedRow.sta2) && !calculatedRow.length && triggerField !=='length')) {
      const sta1Feet = parseStaToFeet(calculatedRow.sta1);
      const sta2Feet = parseStaToFeet(calculatedRow.sta2);
      if (!isNaN(sta1Feet) && !isNaN(sta2Feet)) {
        const lengthNum = Math.abs(sta2Feet - sta1Feet);
        calculatedRow.length = lengthNum > 0 ? lengthNum.toFixed(2) : '';
      } else if (!calculatedRow.length) { // Keep manual length if it exists and stations are incomplete
        calculatedRow.length = '';
      }
    }
    
    const lengthValue = parseFloat(calculatedRow.length); // Use current length (manual or calculated)
    const widthFeet = parseFloat(calculatedRow.width);

    // SY calculation: Triggered by sta1/sta2/width/length changes, or if SY is empty but L/W are valid.
    // User can manually override 'sy'.
    if (['sta1', 'sta2', 'width', 'length'].includes(triggerField || '') ||
        (lengthValue > 0 && widthFeet > 0 && !calculatedRow.sy && triggerField !=='sy')) {
       if (!isNaN(lengthValue) && lengthValue > 0 && !isNaN(widthFeet) && widthFeet > 0) {
        const syNum = (lengthValue * widthFeet) / 9;
        calculatedRow.sy = syNum > 0 ? syNum.toFixed(2) : '';
      } else if (!calculatedRow.sy) { // Keep manual SY if it exists and L/W are incomplete for calc
        calculatedRow.sy = '';
      }
    }
    
    // LBS and RATE calculations based on individual row's TONS and its current SY (manual or calculated)
    const syValue = parseFloat(calculatedRow.sy); // current SY (could be manual)
    const tonsValue = parseFloat(calculatedRow.tons); // current TONS (manual)

    if (tonsValue > 0) { 
      const lbsNum = tonsValue * 2000;
      calculatedRow.lbs = lbsNum.toFixed(0);
      if (syValue > 0) { 
        const rateNum = lbsNum / syValue;
        calculatedRow.rate = rateNum.toFixed(2);
      } else {
        calculatedRow.rate = ''; 
      }
    } else { 
      calculatedRow.lbs = ''; 
      calculatedRow.rate = ''; 
    }
    
    // totalTons is not calculated for an individual row, it's a summary concept.
    return calculatedRow;
  };


  const calculateAndUpdateBlockSummary = (currentRows: FieldBookRow[], blockStartIndex: number): FieldBookRow[] => {
    const mutableRows = [...currentRows]; 
    const blockEndIndex = Math.min(blockStartIndex + 4, mutableRows.length - 1);
    const summaryRowIndex = blockEndIndex;
    
    if (!mutableRows[summaryRowIndex]) return mutableRows; 
    const summaryRow = { ...mutableRows[summaryRowIndex] }; // Operate on a copy

    if (mutableRows[blockStartIndex]) {
      summaryRow.sta1 = mutableRows[blockStartIndex].sta1; // Contextual STA1
    } else {
      summaryRow.sta1 = '';
    }
    
    let sumOfLengthsInBlock = 0;
    let sumOfSYInBlock = 0;
    let sumOfTonsInBlock = 0;

    for (let i = blockStartIndex; i <= blockEndIndex; i++) {
      if (mutableRows[i]) {
        // Ensure each individual row's own calculations are up-to-date using its current values
        // This is important if direct edits to length/sy were made on rows 1-4
        mutableRows[i] = calculateIndividualRow({ ...mutableRows[i] }); 
        
        sumOfLengthsInBlock += parseFloat(mutableRows[i].length || '0');
        sumOfSYInBlock += parseFloat(mutableRows[i].sy || '0');
        sumOfTonsInBlock += parseFloat(mutableRows[i].tons || '0'); 
      }
    }
    
    summaryRow.length = sumOfLengthsInBlock > 0 ? sumOfLengthsInBlock.toFixed(2) : '';
    summaryRow.sy = sumOfSYInBlock > 0 ? sumOfSYInBlock.toFixed(2) : '';
    summaryRow.totalTons = sumOfTonsInBlock > 0 ? sumOfTonsInBlock.toFixed(2) : '';

    if (sumOfTonsInBlock > 0) {
      const totalLbsForBlock = sumOfTonsInBlock * 2000;
      summaryRow.lbs = totalLbsForBlock.toFixed(0);
    } else {
      summaryRow.lbs = '';
    }

    const totalLbsNumForRate = parseFloat(summaryRow.lbs); // Use the just calculated summary lbs
    const totalSYNumForRate = parseFloat(summaryRow.sy); // Use the summed block SY

    if (!isNaN(totalLbsNumForRate) && totalLbsNumForRate > 0 && !isNaN(totalSYNumForRate) && totalSYNumForRate > 0) {
      const blockRate = totalLbsNumForRate / totalSYNumForRate;
      summaryRow.rate = blockRate.toFixed(2);
    } else {
      summaryRow.rate = '';
    }
        
    mutableRows[summaryRowIndex] = summaryRow; // Put the updated summary row back

    // Clear 'totalTons' for non-summary rows (rows 1-4 of the block)
    for (let i = blockStartIndex; i < summaryRowIndex; i++) {
        if(mutableRows[i]) {
            mutableRows[i] = { ...mutableRows[i], totalTons: '' }; 
        }
    }
    return mutableRows;
  };

  const handleInputChange = (rowIndex: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    setRows(prevRows => {
      let newRows = prevRows.map(r => ({...r})); // Deep copy rows
      if (!newRows[rowIndex]) return prevRows;

      const oldRow = { ...newRows[rowIndex] };
      const updatedRowPartial = { ...oldRow, [field]: value };
      
      newRows[rowIndex] = calculateIndividualRow(updatedRowPartial, field); 

      const blockStartIndex = Math.floor(rowIndex / 5) * 5;
      newRows = calculateAndUpdateBlockSummary(newRows, blockStartIndex);
      
      return newRows;
    });
  };

  const recalculateAllDataRows = () => {
    setRows(prevRows => {
      let newRows = prevRows.map(r => ({...r}));
      for (let i = 0; i < newRows.length; i++) {
        // For rows that are not summary rows, ensure their totalTons is cleared.
        if((i + 1) % 5 !== 0) {
            newRows[i] = { ...calculateIndividualRow(newRows[i]), totalTons: '' };
        } else {
            newRows[i] = calculateIndividualRow(newRows[i]); // For summary row, individual calc first
        }
      }
      // Then, calculate all block summaries
      for (let i = 0; i < newRows.length; i += 5) {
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
    // Perform a final recalculation before saving to ensure data integrity
    let newRows = rows.map(r => ({...r}));
    for (let i = 0; i < newRows.length; i++) {
        if((i + 1) % 5 !== 0) {
            newRows[i] = { ...calculateIndividualRow(newRows[i]), totalTons: '' };
        } else {
            newRows[i] = calculateIndividualRow(newRows[i]);
        }
    }
    for (let i = 0; i < newRows.length; i += 5) {
        newRows = calculateAndUpdateBlockSummary(newRows, i);
    }
    setRows(newRows); // Update state with freshly recalculated rows

    const nonEmptyRows = newRows.filter(row =>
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
    // Perform a final recalculation before exporting
    let csvRows = rows.map(r => ({...r}));
    for (let i = 0; i < csvRows.length; i++) {
        if((i + 1) % 5 !== 0) {
            csvRows[i] = { ...calculateIndividualRow(csvRows[i]), totalTons: '' };
        } else {
            csvRows[i] = calculateIndividualRow(csvRows[i]);
        }
    }
    for (let i = 0; i < csvRows.length; i += 5) {
        csvRows = calculateAndUpdateBlockSummary(csvRows, i);
    }

    const dataRowsToExport = csvRows.filter(row =>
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
            // totalTons should only appear on summary rows (5th row of a block)
            if (col.key === 'totalTons' && (row.id + 1) % 5 !== 0) { 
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
              Enter data. Calculations are automatic but can be overridden. Every 5th row summarizes the block.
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
                const isSummaryRowInBlock = (rowIndex + 1) % 5 === 0;
                const rowClass = isSummaryRowInBlock ? "bg-accent/20 hover:bg-accent/30" : "";
                const isFirstRowInBlock = rowIndex % 5 === 0;

                return (
                  <TableRow key={row.id} className={rowClass}>
                    <TableCell className={`font-medium sticky left-0 z-10 ${isSummaryRowInBlock ? 'bg-accent/20' : 'bg-card'}`}>{rowIndex + 1}</TableCell>
                    {dataColumns.map((col) => {
                      let cellValue = row[col.key as keyof FieldBookRow];
                      let currentPlaceholder = col.placeholder || '';
                      
                      if (isFirstRowInBlock && col.key === 'sta1') currentPlaceholder = 'Start 5-truck segment';
                      if (isSummaryRowInBlock && col.key === 'sta2') currentPlaceholder = 'End 5-truck segment';
                      
                      // totalTons is only shown on summary row
                      if (col.key === 'totalTons' && !isSummaryRowInBlock) {
                         cellValue = ''; 
                      }
                      
                      return (
                        <TableCell key={col.key} className="p-1">
                          <Input
                            type={col.type || "text"}
                            value={cellValue ?? ''} 
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id'>, e.target.value)
                            }
                            className={`w-full h-8 text-sm px-2 ${(isSummaryRowInBlock && ['length', 'sy', 'totalTons', 'lbs', 'rate'].includes(col.key)) ? 'font-semibold' : ''}`}
                            placeholder={currentPlaceholder}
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
    
    
