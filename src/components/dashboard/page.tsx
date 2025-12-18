
"use client";
import { useEffect, useState, useMemo } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, AlertTriangle, BookOpenText, ClipboardEdit, ListChecks, Edit, Camera, FileDown, Image as ImageIcon, Ruler, Search, X, Video } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import {
    getAllEntriesGroupedByProject,
} from '@/services/firestoreService';
import type { DashboardEntry } from '@/types/forms';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import type { Timestamp } from 'firebase/firestore';
import NextImage from 'next/image';
import { useDebounce } from 'use-debounce';

const formatDateSafe = (dateValue: any): string => {
  if (!dateValue) return 'N/A';
  try {
    const date = (dateValue.toDate && typeof dateValue.toDate === 'function') ? dateValue.toDate() : new Date(dateValue);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return format(date, 'MM/dd/yyyy hh:mm a');
  } catch (error) {
    console.error("Error formatting date:", dateValue, error);
    return 'Date Format Error';
  }
};


const getEntryDetails = (entry: DashboardEntry) => {
    const date = formatDateSafe(entry.updatedAt);

    switch (entry.type) {
        case 'ALDOT BC-101':
            return { icon: <ClipboardEdit className="h-5 w-5 text-primary" />, date, info: `Inspector: ${entry.inspectorName}` };
        case 'Field Book':
            return { 
                icon: entry.entryType === 'summary' ? <ListChecks className="h-5 w-5 text-primary" /> : <BookOpenText className="h-5 w-5 text-primary" />, 
                date,
                info: `${entry.rows.length} rows` 
            };
        case 'Defect Report':
             const thumbnails = (
                <div className="flex gap-1 mt-1">
                    {entry.attachments.slice(0, 4).map((att, idx) => (
                        <NextImage key={idx} src={att.storagePath} alt={att.fileName} width={32} height={32} className="w-8 h-8 object-cover rounded-sm" />
                    ))}
                </div>
            );
            return { icon: <Camera className="h-5 w-5 text-primary" />, date, info: `"${entry.title}" - ${entry.attachments.length} photos`, thumbnails };
        case 'Video Report':
             return { icon: <Video className="h-5 w-5 text-primary" />, date, info: `Video report for project` };
        case 'Road Assessment':
             return { icon: <Search className="h-5 w-5 text-primary" />, date, info: `AI road assessment` };
        case 'Project Photos':
            return { icon: <ImageIcon className="h-5 w-5 text-primary" />, date, info: `${entry.attachmentCount} photos` };
        case 'Stripe Quantities':
            return { icon: <Ruler className="h-5 w-5 text-primary" />, date, info: `${entry.rowCount} rows, ${entry.totalMileage.toFixed(2)} total miles` };
    }
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Record<string, DashboardEntry[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery] = useDebounce(searchQuery, 300);
  
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);
      try {
        const groupedEntries = await getAllEntriesGroupedByProject();
        setProjects(groupedEntries);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
        setError(`Failed to load dashboard data: ${errorMessage}`);
        toast({ variant: "destructive", title: "Error", description: `Failed to load dashboard data. ${errorMessage}` });
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [toast]);

  const filteredProjectNames = useMemo(() => {
    if (!debouncedSearchQuery) {
      return [];
    }
    return Object.keys(projects)
      .filter(projectName => 
        projectName.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
      )
      .sort();
  }, [debouncedSearchQuery, projects]);

  const handleViewEntry = (entry: DashboardEntry) => {
    let path = '';
    switch (entry.type) {
      case 'ALDOT BC-101':
        path = `/aldot-bc-101/edit/${entry.id}`;
        break;
      case 'Field Book':
        path = entry.entryType === 'summary' ? `/field-book-summary/edit/${entry.id}` : `/field-book/edit/${entry.id}`;
        break;
      case 'Defect Report':
         // This feature is removed, but we keep the navigation to avoid crashing on old data.
        // It will lead to a generic edit page that may or may not work.
        // A better approach would be a migration, but for now this prevents a crash.
        path = `/reports/edit/${entry.id}`;
        break;
      case 'Video Report':
        path = `/video-report/edit/${entry.id}`;
        break;
      case 'Road Assessment':
        path = `/road-assessment/edit/${entry.id}`;
        break;
      case 'Project Photos':
        path = `/project-photos/edit/${entry.id}`;
        break;
      case 'Stripe Quantities':
        path = `/stripe-quantities/edit/${entry.id}`;
        break;
      default:
        toast({
          variant: "destructive",
          title: "Error",
          description: "Unknown entry type for viewing/editing.",
        });
        return;
    }
    router.push(path);
  };

  const handleExportPdf = (entry: DashboardEntry) => {
    let printUrl = '';
    switch (entry.type) {
        case 'Defect Report':
            printUrl = `/reports/${entry.id}/print`;
            break;
        case 'ALDOT BC-101':
            printUrl = `/aldot-bc-101/${entry.id}/print`;
            break;
        case 'Field Book':
            printUrl = entry.entryType === 'summary' 
                ? `/field-book-summary/${entry.id}/print` 
                : `/field-book/${entry.id}/print`;
            break;
        case 'Stripe Quantities':
            printUrl = `/stripe-quantities/${entry.id}/print`;
            break;
        default:
            return;
    }
    window.open(printUrl, '_blank');
  };

  if (loading) {
    return (
        <AppLayout>
            <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">Loading projects...</p>
            </div>
        </AppLayout>
    );
  }

  if (error) {
    return (
        <AppLayout>
            <Alert variant="destructive" className="max-w-2xl mx-auto">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Error Loading Dashboard</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        </AppLayout>
    );
  }
  
  return (
    <AppLayout>
      <div className="space-y-8">
        <Card className="shadow-lg">
            <CardHeader>
                <CardTitle className="text-2xl font-semibold flex items-center gap-2">
                Project Dashboard
                </CardTitle>
                <CardDescription>Search for projects by name or number.</CardDescription>
                <div className="relative pt-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search for projects..."
                        className="pl-10 text-lg h-12"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8"
                            onClick={() => setSearchQuery('')}
                        >
                            <X className="h-5 w-5 text-muted-foreground" />
                        </Button>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                {!debouncedSearchQuery ? (
                    <div className="text-center py-10">
                        <p className="text-muted-foreground">Enter a search term to find projects.</p>
                    </div>
                ) : filteredProjectNames.length === 0 ? (
                    <div className="text-center py-10">
                        <p className="text-muted-foreground">No projects found matching your search.</p>
                        <p className="text-sm text-muted-foreground">Try a different keyword or project number.</p>
                    </div>
                ) : (
                    <Accordion type="single" collapsible className="w-full" defaultValue={filteredProjectNames.length === 1 ? filteredProjectNames[0] : undefined}>
                        {filteredProjectNames.map(projectName => (
                            <AccordionItem value={projectName} key={projectName}>
                                <AccordionTrigger className="text-xl font-medium hover:no-underline">
                                    {projectName}
                                </AccordionTrigger>
                                <AccordionContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="w-[20%]">Type</TableHead>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Details</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {projects[projectName].map((entry) => {
                                                if (entry.type === 'Defect Report') return null; // Hide old defect reports
                                                const details = getEntryDetails(entry);
                                                const canPrint = ['Defect Report', 'ALDOT BC-101', 'Field Book', 'Stripe Quantities'].includes(entry.type);
                                                return (
                                                    <TableRow key={`${entry.type}-${entry.id}`}>
                                                        <TableCell className="font-medium flex items-center gap-2">
                                                            {details?.icon} {entry.type}
                                                        </TableCell>
                                                        <TableCell>{details?.date}</TableCell>
                                                        <TableCell>
                                                            {details?.info}
                                                            {details && 'thumbnails' in details && details.thumbnails}
                                                        </TableCell>
                                                        <TableCell className="text-right space-x-2">
                                                            <Button variant="outline" size="sm" onClick={() => handleViewEntry(entry)}>
                                                                <Edit className="mr-1 h-4 w-4" /> View/Edit
                                                            </Button>
                                                            {canPrint && (
                                                                <Button variant="secondary" size="sm" onClick={() => handleExportPdf(entry)}>
                                                                    <FileDown className="mr-1 h-4 w-4" /> PDF
                                                                </Button>
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                )
                                            })}
                                        </TableBody>
                                    </Table>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                )}
            </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
