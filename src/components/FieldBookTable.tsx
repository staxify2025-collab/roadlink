
"use client";
import { useState, type ChangeEvent, type FC } from 'react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Download } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface FieldBookRow {
  id: number;
  sta1: string;
  sta2: string;
  lw: string;
  sy: string;
  ticket: string;
  tons: string;
  totalTons: string;
  lbs: string;
  rate: string;
  remarks: string;
}

const initialRows = Array(70).fill(null).map((_, index) => ({
  id: index,
  sta1: '',
  sta2: '',
  lw: '',
  sy: '',
  ticket: '',
  tons: '',
  totalTons: '',
  lbs: '',
  rate: '',
  remarks: '',
}));

const columns = [
  { key: 'sta1', label: 'STA' },
  { key: 'sta2', label: 'STA' },
  { key: 'lw', label: 'L/W' },
  { key: 'sy', label: 'SY' },
  { key: 'ticket', label: 'TICKET #' },
  { key: 'tons', label: 'TONS' },
  { key: 'totalTons', label: 'TOTAL TONS' },
  { key: 'lbs', label: 'LBS/SY' },
  { key: 'rate', label: 'RATE' },
  { key: 'remarks', label: 'REMARKS' },
];

const FieldBookTable: FC = () => {
  const [rows, setRows] = useState<FieldBookRow[]>(initialRows);

  const handleInputChange = (index: number, field: keyof Omit<FieldBookRow, 'id'>, value: string) => {
    const newRows = [...rows];
    newRows[index] = { ...newRows[index], [field]: value };
    setRows(newRows);
  };

  const exportToCSV = () => {
    const header = columns.map(c => c.label).join(',') + '\n';
    const csvRows = rows.map(row => 
      columns.map(col => `"${row[col.key as keyof Omit<FieldBookRow, 'id'>].replace(/"/g, '""')}"`).join(',')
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
        <div className="flex justify-between items-center">
          <CardTitle className="text-2xl font-semibold">Field Book</CardTitle>
          <Button onClick={exportToCSV} variant="outline" size="sm">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
        <CardDescription>Enter your field data below. The table is scrollable horizontally and vertically.</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="w-full rounded-md border"> {/* Removed whitespace-nowrap */}
          <Table className="whitespace-nowrap"> {/* Added whitespace-nowrap, removed min-w-full */}
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px] sticky left-0 bg-card z-10">Row</TableHead>
                {columns.map((col) => (
                  <TableHead key={col.key} className="min-w-[100px] text-center">{col.label}</TableHead>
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
                        type="text"
                        value={row[col.key as keyof Omit<FieldBookRow, 'id'>]}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          handleInputChange(rowIndex, col.key as keyof Omit<FieldBookRow, 'id'>, e.target.value)
                        }
                        className="w-full h-8 text-sm"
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
