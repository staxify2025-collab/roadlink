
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

// All data columns are now input: true by default, meaning they are editable.
// Auto-calculation will populate them, but user can override.
// Overrides in summary row's calculated fields will be overwritten by next calc.
const dataColumns = [
  { key: 'sta1', label: 'STA 1', type: 'text', placeholder: '', input: true },
  { key: 'sta2', label: 'STA 2', type: 'text', placeholder: '', input: true },
  { key: 'length', label: 'Length (ft)', type: 'number', placeholder: '', input: true },
  { key: 'width', label: 'Width (ft)', type: 'number', placeholder: '', input: true },
  { key: 'sy', label: 'SY', type: 'number', placeholder: '', input: true },
  { key: 'ticket', label: 'TICKET #', type: 'text', placeholder: '', input: true },
  { key: 'tons', label: 'TONS', type: 'number', placeholder: '', input: true },
  { key: 'totalTons', label: 'TOTAL TONS', type: 'text', placeholder: '', input: true},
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

    const sta1Feet = parseStaToFeet(calculatedRow.sta1);
    const sta2Feet = parseStaToFeet(calculatedRow.sta2);
    const widthFeet = parseFloat(calculatedRow.width);
    
    // Auto-calculate Length if STA1/STA2 changed OR if length is currently empty and STAs are valid
    // User can override this by typing into Length field.
    if (['sta1', 'sta2'].includes(triggerField || '') && !isNaN(sta1Feet) && !isNaN(sta2Feet)) {
      const lengthNum = Math.abs(sta2Feet - sta1Feet);
      calculatedRow.length = lengthNum > 0 ? lengthNum.toFixed(2) : '';
    }

    const lengthValue = parseFloat(calculatedRow.length);

    // Auto-calculate SY if width/length changed OR if SY is currently empty and length/width are valid
    // User can override this by typing into SY field.
    if (['width', 'length', 'sta1', 'sta2'].includes(triggerField || '') && !isNaN(lengthValue) && !isNaN(widthFeet) && widthFeet > 0) {
        const syNum = (lengthValue * widthFeet) / 9;
        calculatedRow.sy = syNum > 0 ? syNum.toFixed(2) : '';
    }

    const syValue = parseFloat(calculatedRow.sy);
    const tonsValue = parseFloat(calculatedRow.tons);

    let lbsNum = NaN;
    if (!isNaN(tonsValue) && tonsValue > 0) {
      lbsNum = tonsValue * 2000;
      calculatedRow.lbs = lbsNum.toFixed(0);
    } else {
      // Only clear LBS if tons is not a positive number. Otherwise, keep manual LBS if tons is blank.
      if (isNaN(tonsValue) || tonsValue <= 0) calculatedRow.lbs = '';
    }
    
    const currentLbs = parseFloat(calculatedRow.lbs);

    if (!isNaN(currentLbs) && currentLbs > 0 && !isNaN(syValue) && syValue > 0) {
      const rateNum = currentLbs / syValue;
      calculatedRow.rate = rateNum.toFixed(2);
    } else {
      // Only clear RATE if its components are invalid. Otherwise, keep manual RATE.
      if (!(!isNaN(currentLbs) && currentLbs > 0 && !isNaN(syValue) && syValue > 0)) calculatedRow.rate = '';
    }
    
    return calculatedRow;
  };


  const calculateAndUpdateBlockSummary = (currentRows: FieldBookRow[], blockStartIndex: number): FieldBookRow[] => {
    const mutableRows = [...currentRows];
    const blockEndIndex = Math.min(blockStartIndex + 4, mutableRows.length - 1);
    const summaryRowIndex = blockEndIndex;
    
    const summaryRow = mutableRows[summaryRowIndex];
    if (!summaryRow) return mutableRows;

    // STA1 on summary row displays STA1 from the block's first row for context.
    if (mutableRows[blockStartIndex]) {
      summaryRow.sta1 = mutableRows[blockStartIndex].sta1;
    }
    
    let blockTotalLength = 0;
    let blockTotalSY = 0;
    let blockTotalTons = 0;

    for (let i = blockStartIndex; i <= blockEndIndex; i++) {
      const currentRow = mutableRows[i];
      if(currentRow){
        // Ensure individual calculations are up-to-date if they haven't been manually overridden.
        // This step is delicate: we only want to auto-calc if the user hasn't explicitly set length/sy.
        // The calculateIndividualRow handles this by only auto-calculating if trigger fields change *or if target is empty*.
        mutableRows[i] = calculateIndividualRow(currentRow); // Recalculate each row in block first
        
        blockTotalLength += parseFloat(mutableRows[i].length || '0');
        blockTotalSY += parseFloat(mutableRows[i].sy || '0');
        blockTotalTons += parseFloat(mutableRows[i].tons || '0');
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

      // Directly update the field that changed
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
        newRows[i] = calculateIndividualRow(newRows[i]);
      }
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
            if ((row.id + 1) % 5 === 0 && col.key === 'totalTons') {
                 cellValue = row.totalTons || '';
            } else if (col.key === 'totalTons' && (row.id+1) % 5 !== 0) { 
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
                const isSummaryRowInBlock = rowIndex % 5 === 4;
                const rowClass = isSummaryRowInBlock ? "bg-accent/20 hover:bg-accent/30" : "";
                const isFirstRowInBlock = rowIndex % 5 === 0;

                return (
                  <TableRow key={row.id} className={rowClass}>
                    <TableCell className={`font-medium sticky left-0 z-10 ${isSummaryRowInBlock ? 'bg-accent/20' : 'bg-card'}`}>{rowIndex + 1}</TableCell>
                    {dataColumns.map((col) => {
                      let cellValue = row[col.key as keyof FieldBookRow];
                      let currentPlaceholder = col.placeholder || '';
                      let isCellReadOnly = false; // Default to editable

                      // Contextual placeholders
                      if (isFirstRowInBlock && col.key === 'sta1') currentPlaceholder = 'Start 5-truck segment';
                      if (isSummaryRowInBlock && col.key === 'sta2') currentPlaceholder = 'End 5-truck segment';
                      
                      // STA1 on summary row displays block's STA1, make it appear read-only for clarity
                      // though technically the input component isn't disabled.
                      if (isSummaryRowInBlock && col.key === 'sta1') {
                         // It will display the copied value from the 1st row of the block
                         // It's "editable" but changing it here doesn't drive summary length directly.
                      }

                      // TotalTons column is only displayed on summary row, blank otherwise.
                      if (col.key === 'totalTons' && !isSummaryRowInBlock) {
                         cellValue = ''; 
                      }
                      
                      return (
                        <TableCell key={col.key} className="p-1">
                          <Input
                            type={col.type || "text"}
                            value={cellValue ?? ''} // Ensure value is not null/undefined for input
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id'>, e.target.value)
                            }
                            readOnly={isCellReadOnly} // All data cells are fundamentally editable
                            className={`w-full h-8 text-sm px-2 ${(isSummaryRowInBlock && ['length', 'sy', 'totalTons', 'lbs', 'rate'].includes(col.key)) ? 'font-semibold' : ''} ${isCellReadOnly ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : '' }`}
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
    
    
