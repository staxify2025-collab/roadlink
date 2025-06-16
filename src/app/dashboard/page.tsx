
"use client";
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Eye } from 'lucide-react';

interface MockFieldBookEntry {
  id: string;
  date: string;
  stationRange: string;
  totalTons: string;
  remarks: string;
}

interface MockAldotFormEntry {
  id: string;
  projectName: string;
  date: string;
  workDayNumber: string;
  contractor: string;
  inspectorName: string;
}

const mockFieldBookEntries: MockFieldBookEntry[] = [
  { id: 'fb1', date: '2024-07-28', stationRange: '10+00 - 15+50', totalTons: '150.25', remarks: 'Paving Lane 1 NB' },
  { id: 'fb2', date: '2024-07-28', stationRange: '15+50 - 20+00', totalTons: '120.75', remarks: 'Paving Lane 1 NB, shoulder' },
  { id: 'fb3', date: '2024-07-29', stationRange: '20+00 - 28+00', totalTons: '210.50', remarks: 'Paving Lane 2 NB, good progress' },
  { id: 'fb4', date: '2024-07-29', stationRange: '5+00 - 10+00 Rev', totalTons: '135.00', remarks: 'Mill and Inlay Section A' },
  { id: 'fb5', date: '2024-07-30', stationRange: '28+00 - 35+00', totalTons: '180.00', remarks: 'Final lift Lane 2 NB' },
];

const mockAldotForms: MockAldotFormEntry[] = [
  { id: 'bc1', projectName: 'US-72 Resurfacing', date: '2024-07-28', workDayNumber: '15', contractor: 'APAC Southeast', inspectorName: 'John Doe' },
  { id: 'bc2', projectName: 'US-72 Resurfacing', date: '2024-07-29', workDayNumber: '16', contractor: 'APAC Southeast', inspectorName: 'John Doe' },
  { id: 'bc3', projectName: 'I-565 Widening', date: '2024-07-29', workDayNumber: '32', contractor: 'Wiregrass Construction', inspectorName: 'Jane Smith' },
  { id: 'bc4', projectName: 'US-72 Resurfacing', date: '2024-07-30', workDayNumber: '17', contractor: 'APAC Southeast', inspectorName: 'John Doe' },
  { id: 'bc5', projectName: 'SR-53 Bridge Repair', date: '2024-07-30', workDayNumber: '5', contractor: 'Miller & Co.', inspectorName: 'Robert Brown' },
];

export default function DashboardPage() {
  const handleViewEntry = (id: string, type: string) => {
    // In a real app, this would navigate to a detailed view or open a modal
    alert(`Viewing ${type} entry ID: ${id}. (Functionality not yet implemented)`);
  };

  return (
    <AppLayout>
      <div className="space-y-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Recent Field Book Entries</CardTitle>
            <CardDescription>A list of recently recorded field book data. (Mock Data)</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Station Range</TableHead>
                  <TableHead>Total Tons</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockFieldBookEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{entry.date}</TableCell>
                    <TableCell>{entry.stationRange}</TableCell>
                    <TableCell>{entry.totalTons}</TableCell>
                    <TableCell className="truncate max-w-xs">{entry.remarks}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => handleViewEntry(entry.id, 'Field Book')}>
                        <Eye className="mr-2 h-4 w-4" /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
             {mockFieldBookEntries.length === 0 && <p className="text-center text-muted-foreground py-4">No field book entries found.</p>}
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">Recent ALDOT BC-101 Forms</CardTitle>
            <CardDescription>A list of recently submitted ALDOT BC-101 daily reports. (Mock Data)</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project Name</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Work Day #</TableHead>
                  <TableHead>Contractor</TableHead>
                  <TableHead>Inspector</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockAldotForms.map((form) => (
                  <TableRow key={form.id}>
                    <TableCell>{form.projectName}</TableCell>
                    <TableCell>{form.date}</TableCell>
                    <TableCell>{form.workDayNumber}</TableCell>
                    <TableCell>{form.contractor}</TableCell>
                    <TableCell>{form.inspectorName}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => handleViewEntry(form.id, 'ALDOT Form')}>
                        <Eye className="mr-2 h-4 w-4" /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {mockAldotForms.length === 0 && <p className="text-center text-muted-foreground py-4">No ALDOT forms found.</p>}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
