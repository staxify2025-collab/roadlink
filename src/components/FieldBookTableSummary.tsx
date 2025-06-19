
"use client";
import { useState, type ChangeEvent, type FC, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Download, RefreshCw, Save, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { saveFieldBookEntry } from '@/services/firestoreService'; // Removed update, get for now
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

const dataColumns = [
  { key: 'sta1', label: 'STA 1', type: 'text', placeholder: '', input: true },
  { key: 'sta2', label: 'STA 2', type: 'text', placeholder: '', input: true },
  { key: 'length', label: 'Length (ft)', type: 'text', placeholder: '', input: true },
  { key: 'width', label: 'Width (ft)', type: 'text', placeholder: '', input: true },
  { key: 'sy', label: 'SY', type: 'text', placeholder: '', input: true },
  { key: 'ticket', label: 'TICKET #', type: 'text', placeholder: '', input: true },
  { key: 'tons', label: 'TONS', type: 'text', placeholder: '', input: true },
  { key: 'totalTons', label: 'TOTAL TONS', type: 'text', placeholder: '', input: true },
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

interface FieldBookTableSummaryProps {
    initialData?: FieldBookEntryDocument | null;
    formId?: string | null;
    entryType?: 'summary'; // To ensure correct type handling
}

const FieldBookTableSummary: FC<FieldBookTableSummaryProps> = ({ initialData = null, formId = null }) => {
  const [rows, setRows] = useState<FieldBookRow[]>(generateInitialRows(70));
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

   useEffect(() => {
    if (initialData && initialData.rows) {
      const mappedRows = initialData.rows.map((row, index) => ({
        ...row,
        id: index // Add client-side id
      }));
      setRows(mappedRows.length > 0 ? mappedRows : generateInitialRows(70));
    }
  }, [initialData]);


  const calculateIndividualRow = (row: FieldBookRow, triggerField?: keyof FieldBookRow): FieldBookRow => {
    const calculatedRow = { ...row };
    let lengthNum = parseFloat(calculatedRow.length);
    let syNum = parseFloat(calculatedRow.sy);

    if (['sta1', 'sta2'].includes(triggerField || '') && calculatedRow.sta1 && calculatedRow.sta2) {
      const sta1Feet = parseStaToFeet(calculatedRow.sta1);
      const sta2Feet = parseStaToFeet(calculatedRow.sta2);
      if (!isNaN(sta1Feet) && !isNaN(sta2Feet)) {
        lengthNum = Math.abs(sta2Feet - sta1Feet);
        calculatedRow.length = lengthNum > 0 ? lengthNum.toFixed(2) : '';
      }
    }
    
    const widthFeet = parseFloat(calculatedRow.width);
    if (['sta1', 'sta2', 'width', 'length'].includes(triggerField || '') && !isNaN(lengthNum) && !isNaN(widthFeet) && widthFeet > 0) {
       if (triggerField !== 'sy') { // Don't recalculate SY if SY itself was the trigger (manual edit)
            syNum = (lengthNum * widthFeet) / 9;
            calculatedRow.sy = syNum > 0 ? syNum.toFixed(2) : '';
       }
    }
    
    const tonsValue = parseFloat(calculatedRow.tons);
    if (!isNaN(tonsValue) && tonsValue > 0) {
      const lbsNum = tonsValue * 2000;
      calculatedRow.lbs = lbsNum.toFixed(0);
      if (!isNaN(syNum) && syNum > 0) {
        const rateNum = lbsNum / syNum;
        calculatedRow.rate = rateNum.toFixed(2);
      } else {
        calculatedRow.rate = '';
      }
    } else {
      calculatedRow.lbs = '';
      calculatedRow.rate = '';
    }
    return calculatedRow;
  };

  const calculateAndUpdateBlockSummary = (currentRows: FieldBookRow[], blockStartIndex: number): FieldBookRow[] => {
    const mutableRows = [...currentRows];
    const blockEndIndex = Math.min(blockStartIndex + 4, mutableRows.length - 1);
    const summaryRowIndex = blockEndIndex;

    if (!mutableRows[summaryRowIndex]) return mutableRows;
    const summaryRow = { ...mutableRows[summaryRowIndex] };

    if (mutableRows[blockStartIndex]) {
      summaryRow.sta1 = mutableRows[blockStartIndex].sta1;
    } else {
      summaryRow.sta1 = '';
    }

    let sumOfLengthsInBlock = 0;
    let sumOfSYInBlock = 0;
    let sumOfTonsInBlock = 0;

    for (let i = blockStartIndex; i <= blockEndIndex; i++) {
      if (mutableRows[i]) {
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
      const totalSYNumForRate = parseFloat(summaryRow.sy);
      if (!isNaN(totalSYNumForRate) && totalSYNumForRate > 0) {
        const blockRate = totalLbsForBlock / totalSYNumForRate;
        summaryRow.rate = blockRate.toFixed(2);
      } else {
        summaryRow.rate = '';
      }
    } else {
      summaryRow.lbs = '';
      summaryRow.rate = '';
    }
    
    mutableRows[summaryRowIndex] = summaryRow;

    for (let i = blockStartIndex; i < summaryRowIndex; i++) {
      if (mutableRows[i]) {
        mutableRows[i] = { ...mutableRows[i], totalTons: '' };
      }
    }
    return mutableRows;
  };

  const handleInputChange = (rowIndex: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    setRows(prevRows => {
      let newRows = prevRows.map(r => ({ ...r }));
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
      let newRows = prevRows.map(r => ({ ...r }));
      for (let i = 0; i < newRows.length; i++) {
        newRows[i] = calculateIndividualRow(newRows[i]);
        if ((i + 1) % 5 !== 0) {
            newRows[i].totalTons = ''; 
        }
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
    let finalRowsToSave = rows.map(r => ({...r}));
    for (let i = 0; i < finalRowsToSave.length; i++) {
        finalRowsToSave[i] = calculateIndividualRow(finalRowsToSave[i]);
         if ((i + 1) % 5 !== 0) {
            finalRowsToSave[i].totalTons = ''; 
        }
    }
    for (let i = 0; i < finalRowsToSave.length; i += 5) {
        finalRowsToSave = calculateAndUpdateBlockSummary(finalRowsToSave, i);
    }
    
    const nonEmptyRows = finalRowsToSave.filter(row =>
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
       if (formId && initialData) {
        // await updateFieldBookEntry(formId, { rows: nonEmptyRows, entryType: 'summary' }, "fieldBookSummaryEntries");
        // toast({
        //   title: "Field Book Summary Updated",
        //   description: `Entry ID: ${formId} updated successfully.`,
        // });
        console.log("Update logic for FieldBook (summary) to be implemented in Phase 2. Form ID:", formId);
        toast({
          title: "Save Action (Update Mode)",
          description: `Update for Summary ID ${formId} not yet implemented. Saving as new for now.`,
        });
        // For now, save as new
         await saveFieldBookEntry({ rows: nonEmptyRows, entryType: 'summary' }, "fieldBookSummaryEntries");
         toast({
          title: "Field Book Summary Saved (as new)",
          description: `New summary entry saved to cloud successfully.`,
        });

      } else {
        const entryId = await saveFieldBookEntry({ rows: nonEmptyRows, entryType: 'summary' }, "fieldBookSummaryEntries");
        toast({
          title: "Field Book Summary Saved",
          description: `Entry ID: ${entryId} saved to cloud successfully.`,
        });
      }
    } catch (error) {
      console.error("Failed to save field book summary:", error);
      toast({
        variant: "destructive",
        title: formId ? "Update Failed" : "Save Failed",
        description: `Could not ${formId ? 'update' : 'save'} field book summary to cloud. Check console.`,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const exportToCSV = () => {
    let csvRows = rows.map(r => ({...r}));
    for (let i = 0; i < csvRows.length; i++) {
        csvRows[i] = calculateIndividualRow(csvRows[i]);
        if((i + 1) % 5 !== 0) {
            csvRows[i].totalTons = '';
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
            return `"${(cellValue).toString().replace(/"/g, '""')}"`;
        }).join(',');
    }).join('\n');

    const csvString = header + csvRowsData;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `field_book_5ticket_summary_export${formId ? `_id-${formId}` : ''}.csv`);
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
  
  const cardTitle = formId ? "Edit Field Book (5-Ticket Summary)" : "Field Book (5-Ticket Summary)";
  const saveButtonText = formId ? "Update in Cloud" : "Save to Cloud";


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex-grow">
            <CardTitle className="text-2xl font-semibold">{cardTitle}</CardTitle>
            <CardDescription>
              Enter data. Every 5th row summarizes the block. All cells are editable.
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
                  <span className="hidden sm:inline">{saveButtonText}</span>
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
                
                return (
                  <TableRow key={row.id} className={rowClass}>
                    <TableCell className={`font-medium sticky left-0 z-10 ${isSummaryRowInBlock ? 'bg-accent/20' : 'bg-card'}`}>{rowIndex + 1}</TableCell>
                    {dataColumns.map((col) => {
                      let cellValue = row[col.key as keyof FieldBookRow];
                      let currentPlaceholder = col.placeholder || '';
                      if (rowIndex % 5 === 0 && col.key === 'sta1') currentPlaceholder = 'Start segment';
                      if (isSummaryRowInBlock && col.key === 'sta2') currentPlaceholder = 'End segment';
                      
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
