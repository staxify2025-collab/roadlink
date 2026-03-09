
"use client";
import { useState, type ChangeEvent, type FC, useEffect, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { FileDown, Ruler, Save, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from "@/hooks/use-toast";
import { useAuth } from '@/contexts/AuthContext';
import { saveStripeQuantities, updateStripeQuantities } from '@/services/firestoreService';
import type { StripeQuantitiesRow, StripeQuantitiesDocument } from '@/types/forms';
import { useRouter } from 'next/navigation';
import { Label } from '@/components/ui/label';

const generateInitialRows = (count: number): StripeQuantitiesRow[] =>
  Array(count).fill(null).map((_, index) => ({
    id: index,
    stations: '',
    footage: '',
    mileage: '',
    type: '',
    color: '',
  }));
  
const columns = [
  { key: 'stations', label: 'Stations (e.g., 100+00 - 105+50)' },
  { key: 'footage', label: 'Footage (ft)' },
  { key: 'mileage', label: 'Mileage (mi)' },
  { key: 'type', label: 'Type' },
  { key: 'color', label: 'Color' },
];

const parseStation = (stationStr: string): number | null => {
    stationStr = stationStr.replace(/\s/g, '');
    const parts = stationStr.split('+');
    if (parts.length !== 2) return null;
    const feet = parseFloat(parts[0]) * 100 + parseFloat(parts[1]);
    return isNaN(feet) ? null : feet;
}

const calculateRowFields = (row: StripeQuantitiesRow): StripeQuantitiesRow => {
  const newRow = { ...row };
  const stationParts = newRow.stations.split('-');
  if (stationParts.length === 2) {
      const startStation = parseStation(stationParts[0]);
      const endStation = parseStation(stationParts[1]);

      if (startStation !== null && endStation !== null) {
          const footage = Math.abs(startStation - endStation);
          newRow.footage = footage.toFixed(2);
          newRow.mileage = (footage / 5280).toFixed(2);
      } else {
          newRow.footage = '';
          newRow.mileage = '';
      }
  } else {
      newRow.footage = '';
      newRow.mileage = '';
  }
  return newRow;
};

interface StripeQuantitiesFormProps {
  initialData?: StripeQuantitiesDocument | null;
  formId?: string | null;
}

const StripeQuantitiesForm: FC<StripeQuantitiesFormProps> = ({ initialData = null, formId: propFormId = null }) => {
  const [projectName, setProjectName] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [rows, setRows] = useState<StripeQuantitiesRow[]>(generateInitialRows(50));
  const { toast } = useToast();
  const router = useRouter();
  const { tenantId } = useAuth();
  const [formId, setFormId] = useState<string | null>(propFormId);
  const [isEditMode, setIsEditMode] = useState(!!(propFormId && initialData));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (initialData && propFormId) {
      const mappedRows = generateInitialRows(50);
      initialData.rows.forEach((row, index) => {
        if (index < mappedRows.length) {
          mappedRows[index] = { ...mappedRows[index], ...row, id: index };
        }
      });
      setRows(mappedRows);
      setProjectName(initialData.projectName || '');
      setReportDate(initialData.reportDate ? new Date(initialData.reportDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
      setFormId(propFormId);
      setIsEditMode(true);
    } else {
      setRows(generateInitialRows(50));
      setProjectName('');
      setReportDate(new Date().toISOString().split('T')[0]);
      setFormId(null);
      setIsEditMode(false);
    }
  }, [initialData, propFormId]);

  const handleInputChange = (index: number, field: keyof Omit<StripeQuantitiesRow, 'id'>, value: string) => {
    setRows(prevRows => {
      const newRows = [...prevRows];
      const currentRow = { ...newRows[index], [field]: value };
      if (field === 'stations') {
        newRows[index] = calculateRowFields(currentRow);
      } else {
        newRows[index] = currentRow;
      }
      return newRows;
    });
  };

  const handleProjectNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setProjectName(e.target.value);
  }

  const handleSave = async () => {
    setIsSaving(true);
    const nonEmptyRowsData = rows.filter(row =>
      Object.values(row).some(val => typeof val === 'string' && val.trim() !== '')
    ).map(({ id, ...rest }) => rest);

    if (nonEmptyRowsData.length === 0 && !projectName) {
      toast({ title: "Nothing to save", description: "Please enter a project name or some data.", variant: "destructive" });
      setIsSaving(false);
      return;
    }
    if (!tenantId) {
      toast({ title: "Error", description: "You must be signed in with a valid tenant to save data.", variant: "destructive" });
      setIsSaving(false);
      return;
    }

    const payload = { projectName, reportDate, rows: nonEmptyRowsData };

    try {
      if (formId) {
        await updateStripeQuantities(formId, payload);
        toast({ title: "Entry Updated!", description: "Stripe quantities have been successfully updated." });
      } else {
        const newId = await saveStripeQuantities({ ...payload, createdAt: new Date() as any, updatedAt: new Date() as any }, tenantId);
        if (newId) {
          setFormId(newId);
          setIsEditMode(true);
          toast({ title: "Entry Saved!", description: "New stripe quantities entry has been created." });
          router.replace(`/stripe-quantities/edit/${newId}`, { scroll: false });
        }
      }
    } catch (e) {
      console.error("Save Error:", e);
      toast({ variant: 'destructive', title: "Save Error", description: "Could not save the stripe quantities." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPdf = () => {
    if (formId) {
      const printUrl = `/stripe-quantities/${formId}/print`;
      window.open(printUrl, '_blank');
    }
  };

  const totalMileage = useMemo(() => {
    return rows.reduce((sum, row) => sum + parseFloat(row.mileage || '0'), 0);
  }, [rows]);

  const cardTitle = isEditMode ? "Edit Stripe Quantities" : "Stripe Quantities";
  const cardDescription = isEditMode ? `Editing entry ID: ${formId}.` : "Enter station ranges to auto-calculate footage and mileage.";

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-lg">
      <CardHeader>
        <CardTitle className="text-2xl font-semibold flex items-center gap-2">
            <Ruler className="h-7 w-7 text-primary" />
            {cardTitle}
        </CardTitle>
        <CardDescription>{cardDescription}</CardDescription>
        <div className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <Label htmlFor="projectName">Project Name/Number</Label>
                <Input
                    id="projectName"
                    name="projectName"
                    value={projectName}
                    onChange={handleProjectNameChange}
                    placeholder="Enter project name to group entries"
                    required
                />
            </div>
            <div>
                <Label htmlFor="reportDate">Report Date</Label>
                <Input
                    id="reportDate"
                    name="reportDate"
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    required
                />
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="w-full rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">#</TableHead>
                {columns.map((col) => {
                  const isCalculated = ['footage', 'mileage'].includes(col.key);
                  return (
                    <TableHead key={col.key} className="min-w-[120px] text-center">
                      {col.label} {isCalculated && <span className="text-xs text-muted-foreground">(auto)</span>}
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, rowIndex) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium text-center">{rowIndex + 1}</TableCell>
                  {columns.map((col) => {
                    const key = col.key as keyof Omit<StripeQuantitiesRow, 'id'>;
                    const isCalculated = ['footage', 'mileage'].includes(key as string);
                    return (
                      <TableCell key={col.key} className="p-1">
                        <Input
                          type="text"
                          value={row[key]}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            handleInputChange(rowIndex, key, e.target.value)
                          }
                          readOnly={isCalculated}
                          className={`w-full h-8 text-sm px-2 text-center ${isCalculated ? 'bg-muted/30 cursor-default focus-visible:ring-0 focus-visible:ring-offset-0' : ''}`}
                          disabled={isSaving}
                        />
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <div className="mt-4 text-right pr-4 font-bold text-lg">
            Total Mileage: {totalMileage.toFixed(2)} mi
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-3 pt-6">
        <Button onClick={handleSave} variant="default" disabled={isSaving}>
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          {isEditMode ? 'Save & Update' : 'Save Entry'}
        </Button>
        <Button type="button" variant="outline" onClick={handleDownloadPdf} disabled={isSaving || !isEditMode}>
          <FileDown className="mr-2 h-4 w-4" />
          Download PDF
        </Button>
      </CardFooter>
    </Card>
  );
};

export default StripeQuantitiesForm;
