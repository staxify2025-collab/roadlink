"use client";
import { useState, type ChangeEvent, type FC, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Download, RefreshCw, Save, Loader2, Edit, CheckCircle, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { saveFieldBookEntry, updateFieldBookEntry } from '@/services/firestoreService';
import type { FieldBookRow, FieldBookEntryDocument } from '@/types/forms';
import { useAutosave } from '@/hooks/useAutosave';
import { useRouter } from 'next/navigation';
import { Label } from './ui/label';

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
    { key: 'length', label: 'Length (ft)', type: 'text', placeholder: '' },
    { key: 'width', label: 'Width (ft)', type: 'text', placeholder: '' },
    { key: 'sy', label: 'SY', type: 'text', placeholder: '' },
    { key: 'ticket', label: 'TICKET #', type: 'text', placeholder: '' },
    { key: 'tons', label: 'TONS', type: 'text', placeholder: '' },
    { key: 'totalTons', label: 'TOTAL TONS', type: 'text', placeholder: '' },
    { key: 'lbs', label: 'LBS', type: 'text', placeholder: '' },
    { key: 'rate', label: 'RATE (lbs/SY)', type: 'text', placeholder: '' },
    { key: 'remarks', label: 'REMARKS', type: 'text', placeholder: '' },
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
    entryType?: 'summary'; 
}

const FieldBookTableSummary: FC<FieldBookTableSummaryProps> = ({ initialData = null, formId: propFormId = null }) => {
  const [projectName, setProjectName] = useState('');
  const [rows, setRows] = useState<FieldBookRow[]>(generateInitialRows(70));
  const { toast } = useToast();
  const router = useRouter();
  const [formId, setFormId] = useState<string | null>(propFormId);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  
  const localDraftKey = `fieldbook_summary_draft_${formId || 'new'}`;
  
  const fullData = { projectName, rows };

  const calculateAllRows = useCallback((currentRows: FieldBookRow[]): FieldBookRow[] => {
    let newRows = currentRows.map(r => ({ ...r }));
    for (let i = 0; i < newRows.length; i++) {
        if ((i + 1) % 5 !== 0) { 
            newRows[i].totalTons = ''; 
        }
    }
    for (let i = 0; i < newRows.length; i += 5) {
        newRows = calculateAndUpdateBlockSummary(newRows, i);
    }
    return newRows;
  }, []);

  const onSave = async (data: typeof fullData): Promise<string | null> => {
    const finalRowsToSave = calculateAllRows(data.rows);
    const nonEmptyRowsData = finalRowsToSave.filter(row =>
      Object.values(row).some(val => typeof val === 'string' && val.trim() !== '' && val !== '0.00' && val !== '0')
    ).map(({id, ...rest}) => rest);

    if (nonEmptyRowsData.length === 0 && !data.projectName) {
      return formId;
    }
    
    const payload = { projectName: data.projectName, rows: nonEmptyRowsData, entryType: 'summary' as const };
    let currentId = formId;

    if (currentId) {
      await updateFieldBookEntry(currentId, payload, "fieldBookSummaryEntries");
    } else {
      const newId = await saveFieldBookEntry(payload, "fieldBookSummaryEntries");
      if (newId) {
        setFormId(newId);
        setIsEditMode(true);
        currentId = newId;
        localStorage.removeItem(localDraftKey);
        router.replace(`/field-book-summary/edit/${newId}`, { scroll: false });
      }
    }
    if (currentId) {
        localStorage.removeItem(`fieldbook_summary_draft_${currentId}`);
    }
    return currentId;
  };
  
  const { isSaving, saveStatus, forceSave } = useAutosave(fullData, onSave, 3000);

  const calculateAndUpdateBlockSummary = (currentRows: FieldBookRow[], blockStartIndex: number): FieldBookRow[] => {
    const mutableRows = [...currentRows];
    const summaryRowIndex = blockStartIndex + 4;
    
    if (summaryRowIndex >= mutableRows.length) return mutableRows;

    const summaryRow = { ...mutableRows[summaryRowIndex] };
    
    summaryRow.sta1 = mutableRows[blockStartIndex]?.sta1 || '';
    
    let sumOfLengths = 0;
    let sumOfSY = 0;
    let sumOfTons = 0;

    for (let i = blockStartIndex; i < summaryRowIndex; i++) {
        const currentRow = mutableRows[i];
        if (currentRow) {
            sumOfLengths += parseFloat(currentRow.length || '0');
            sumOfSY += parseFloat(currentRow.sy || '0');
            sumOfTons += parseFloat(currentRow.tons || '0');
        }
    }
    // Include the 5th row's TONS in the total, but not its Length or SY.
    sumOfTons += parseFloat(mutableRows[summaryRowIndex]?.tons || '0');


    summaryRow.length = sumOfLengths > 0 ? sumOfLengths.toFixed(2) : '';
    summaryRow.sy = sumOfSY > 0 ? sumOfSY.toFixed(2) : '';
    summaryRow.totalTons = sumOfTons > 0 ? sumOfTons.toFixed(2) : '';

    if (sumOfTons > 0) {
      const totalLbs = sumOfTons * 2000;
      summaryRow.lbs = totalLbs.toFixed(0);
      if (sumOfSY > 0) {
        summaryRow.rate = (totalLbs / sumOfSY).toFixed(2);
      } else {
        summaryRow.rate = '';
      }
    } else {
      summaryRow.lbs = '';
      summaryRow.rate = '';
    }

    mutableRows[summaryRowIndex] = summaryRow;
    return mutableRows;
  };

  const calculateIndividualRow = (row: FieldBookRow, triggerField?: keyof FieldBookRow): FieldBookRow => {
    const newRow = { ...row };
    
    const sta1Feet = parseStaToFeet(newRow.sta1);
    const sta2Feet = parseStaToFeet(newRow.sta2);
    
    if (['sta1', 'sta2'].includes(triggerField || '') && !isNaN(sta1Feet) && !isNaN(sta2Feet)) {
      newRow.length = Math.abs(sta2Feet - sta1Feet).toFixed(2);
    }
    
    const length = parseFloat(newRow.length);
    const width = parseFloat(newRow.width);

    if (['sta1', 'sta2', 'length', 'width'].includes(triggerField || '') && !isNaN(length) && !isNaN(width)) {
      newRow.sy = ((length * width) / 9).toFixed(2);
    }

    const tons = parseFloat(newRow.tons);
    const sy = parseFloat(newRow.sy);
    
    if (!isNaN(tons) && tons > 0) {
        const lbs = tons * 2000;
        newRow.lbs = lbs.toFixed(0);
        if (!isNaN(sy) && sy > 0) {
            newRow.rate = (lbs / sy).toFixed(2);
        } else {
            newRow.rate = '';
        }
    } else {
        newRow.lbs = '';
        newRow.rate = '';
    }

    return newRow;
  };

  const handleInputChange = (rowIndex: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    setRows(prevRows => {
      let newRows = prevRows.map(r => ({ ...r }));
      if (!newRows[rowIndex]) return prevRows;

      const updatedRow = { ...newRows[rowIndex], [field]: value };
      newRows[rowIndex] = calculateIndividualRow(updatedRow, field);
      
      const blockStartIndex = Math.floor(rowIndex / 5) * 5;
      newRows = calculateAndUpdateBlockSummary(newRows, blockStartIndex);
      
      try {
        localStorage.setItem(localDraftKey, JSON.stringify({projectName, rows: newRows}));
      } catch (e) {
        console.warn("Could not save local draft", e);
      }
      return newRows;
    });
  };

  const handleProjectNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newProjectName = e.target.value;
    setProjectName(newProjectName);
    try {
        localStorage.setItem(localDraftKey, JSON.stringify({ projectName: newProjectName, rows }));
      } catch(e) {
        console.warn("Could not save local draft", e);
      }
  }

  const handleManualSave = async () => {
    const result = await forceSave();
    if (result === 'saved') {
        toast({ title: "Saved!", description: "Field book summary has been successfully saved." });
    } else if (result === 'error') {
        toast({ variant: 'destructive', title: "Save Error", description: "Could not save the field book summary." });
    }
  };


  useEffect(() => {
    if (initialData && propFormId) {
      const mappedRows = generateInitialRows(70);
      initialData.rows.forEach((row, index) => {
        if(index < mappedRows.length) {
            mappedRows[index] = { ...mappedRows[index], ...row, id: index };
        }
      });
      setRows(calculateAllRows(mappedRows));
      setProjectName(initialData.projectName || '');
      setFormId(propFormId);
      setIsEditMode(true);
    } else {
        try {
            const localDraft = localStorage.getItem(localDraftKey);
            if(localDraft) {
                const draftData = JSON.parse(localDraft);
                setRows(draftData.rows || generateInitialRows(70));
                setProjectName(draftData.projectName || '');
            } else {
                 setRows(generateInitialRows(70));
                 setProjectName('');
            }
        } catch(e) {
            console.warn("Could not load local draft", e);
            setRows(generateInitialRows(70));
            setProjectName('');
        }
      setFormId(null);
      setIsEditMode(false);
    }
  }, [initialData, propFormId, calculateAllRows]);

  const recalculateAllDataRows = () => {
    setRows(prevRows => calculateAllRows(prevRows));
    toast({
      title: "Recalculated",
      description: "All calculations have been updated.",
    });
  };

  const exportToCSV = () => {
    const finalRows = calculateAllRows(rows);
    const dataRowsToExport = finalRows.filter(row =>
      Object.values(row).some(val => typeof val === 'string' && val.trim() !== '' && val !== '0.00' && val !== '0')
    );

    if (dataRowsToExport.length === 0) {
      toast({ variant: "destructive", title: "No Data", description: "Cannot export an empty field book." });
      return;
    }

    const header = dataColumns.map(c => c.label).join(',') + '\n';
    const csvRowsData = dataRowsToExport.map((row) => {
        return dataColumns.map(col => `"${(row[col.key as keyof FieldBookRow] || '').toString().replace(/"/g, '""')}"`).join(',');
    }).join('\n');

    const csvString = header + csvRowsData;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `field_book_5ticket_summary_export${formId ? `_id-${formId}` : ''}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({ title: "CSV Exported", description: "Field book summary data has been exported to CSV." });
  };
  
  const cardTitle = isEditMode ? "Edit Field Book (5-Ticket Summary)" : "Field Book (5-Ticket Summary)";
  const cardDescription = isEditMode ? `Editing entry ID: ${formId}.` : "Enter data. Summaries auto-calculate. Changes are saved automatically.";
  
  const renderSaveStatus = () => {
    switch (saveStatus) {
      case 'saving':
        return <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</>;
      case 'saved':
        return <><CheckCircle className="mr-2 h-4 w-4 text-green-500" />Saved</>;
      case 'error':
        return <><AlertTriangle className="mr-2 h-4 w-4 text-destructive" />Save Error</>;
      default:
        return 'Not Saved';
    }
  };


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex-grow">
            <CardTitle className="text-2xl font-semibold">{cardTitle}</CardTitle>
            <CardDescription>{cardDescription}</CardDescription>
          </div>
          <div className="flex gap-2 flex-wrap items-center">
             <div className="text-sm text-muted-foreground flex items-center p-2 rounded-lg bg-muted h-9">
                {renderSaveStatus()}
            </div>
            <Button onClick={handleManualSave} variant="default" size="sm" disabled={isSaving}>
              <Save className="mr-0 sm:mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Save Manually</span>
            </Button>
            <Button onClick={recalculateAllDataRows} variant="outline" size="sm" title="Recalculate all summaries" disabled={isSaving}>
              <RefreshCw className="mr-0 sm:mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Recalculate</span>
            </Button>
            <Button onClick={exportToCSV} variant="outline" size="sm" disabled={isSaving || !isEditMode}>
              <Download className="mr-0 sm:mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </Button>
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
                      let cellValue = row[col.key as keyof FieldBookRow] || '';
                      
                      return (
                        <TableCell key={col.key} className="p-1">
                          <Input
                            type={col.type || "text"}
                            value={cellValue} 
                            onChange={(e: ChangeEvent<HTMLInputElement>) =>
                              handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id'>, e.target.value)
                            }
                            className={`w-full h-8 text-sm px-2`}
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
