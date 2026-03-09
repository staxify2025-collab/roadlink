"use client";
import { useEffect, useState, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
    Loader2, 
    ArrowLeft, 
    Plus, 
    ClipboardEdit, 
    BookOpenText, 
    ListChecks, 
    Ruler, 
    FileDown, 
    ImageIcon, 
    Video,
    Scan
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { getAllEntriesGroupedByProject } from '@/services/firestoreService';
import type { DashboardEntry } from '@/types/forms';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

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

export default function ProjectDetailPage() {
    const { projectName: encodedProjectName } = useParams();
    const projectName = decodeURIComponent(encodedProjectName as string);
    const [entries, setEntries] = useState<DashboardEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const { tenantId, isLoading: isAuthLoading } = useAuth();
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        const fetchProjectData = async () => {
            if (isAuthLoading || !tenantId) return;

            setLoading(true);
            try {
                const groupedEntries = await getAllEntriesGroupedByProject(tenantId);
                setEntries(groupedEntries[projectName] || []);
            } catch (err) {
                console.error("Error fetching project entries:", err);
                toast({ variant: "destructive", title: "Error", description: "Failed to load project details." });
            } finally {
                setLoading(false);
            }
        };

        fetchProjectData();
    }, [tenantId, isAuthLoading, projectName, toast]);

    const categorizedEntries = useMemo(() => {
        return entries.reduce((acc, entry) => {
            if (!acc[entry.type]) acc[entry.type] = [];
            acc[entry.type].push(entry);
            return acc;
        }, {} as Record<string, DashboardEntry[]>);
    }, [entries]);

    const handleViewEntry = (entry: DashboardEntry) => {
        let path = '';
        switch (entry.type) {
            case 'ALDOT BC-101': path = `/aldot-bc-101/edit/${entry.id}`; break;
            case 'Field Book': path = entry.entryType === 'summary' ? `/field-book-summary/edit/${entry.id}` : `/field-book/edit/${entry.id}`; break;
            case 'Video Report': path = `/video-report/edit/${entry.id}`; break;
            case 'Stripe Quantities': path = `/stripe-quantities/edit/${entry.id}`; break;
            case 'Delivery Ticket': path = `/delivery-tickets/edit/${entry.id}`; break;
        }
        router.push(path);
    };

    if (loading) {
        return (
            <AppLayout>
                <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="mt-4 text-muted-foreground">Loading project details...</p>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.push('/dashboard')}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">{projectName}</h1>
                        <p className="text-muted-foreground">Project Package Overview</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card className="md:col-span-3">
                        <CardHeader>
                            <div className="flex justify-between items-center">
                                <div>
                                    <CardTitle>Documents</CardTitle>
                                    <CardDescription>Everything attached to this project</CardDescription>
                                </div>
                                <div className="flex gap-2">
                                    <Button onClick={() => router.push(`/delivery-tickets/new?projectName=${encodedProjectName}`)} className="flex items-center gap-2">
                                        <Scan className="h-4 w-4" /> Scan Ticket
                                    </Button>
                                    <Button variant="outline" className="flex items-center gap-2">
                                        <Plus className="h-4 w-4" /> New Report
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <Tabs defaultValue="all" className="w-full">
                                <TabsList>
                                    <TabsTrigger value="all">All ({entries.length})</TabsTrigger>
                                    <TabsTrigger value="field-books">Field Books ({categorizedEntries['Field Book']?.length || 0})</TabsTrigger>
                                    <TabsTrigger value="tickets">Tickets ({categorizedEntries['Delivery Ticket']?.length || 0})</TabsTrigger>
                                    <TabsTrigger value="reports">Other Reports</TabsTrigger>
                                </TabsList>
                                
                                <TabsContent value="all" className="mt-6 space-y-4">
                                    {entries.length === 0 ? (
                                        <div className="text-center py-12 border-2 border-dashed rounded-lg">
                                            <p className="text-muted-foreground">No documents found for this project.</p>
                                        </div>
                                    ) : (
                                        entries.map(entry => (
                                            <div key={entry.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer" onClick={() => handleViewEntry(entry)}>
                                                <div className="flex items-center gap-4">
                                                    <div className="p-2 bg-primary/10 rounded-full text-primary">
                                                        {entry.type === 'Field Book' && <BookOpenText className="h-5 w-5" />}
                                                        {entry.type === 'Delivery Ticket' && <FileDown className="h-5 w-5" />}
                                                        {entry.type === 'ALDOT BC-101' && <ClipboardEdit className="h-5 w-5" />}
                                                        {entry.type === 'Stripe Quantities' && <Ruler className="h-5 w-5" />}
                                                        {entry.type === 'Video Report' && <Video className="h-5 w-5" />}
                                                        {entry.type === 'Project Photos' && <ImageIcon className="h-5 w-5" />}
                                                    </div>
                                                    <div>
                                                        <div className="font-medium">{entry.type}</div>
                                                        <div className="text-sm text-muted-foreground">{formatDateSafe(entry.updatedAt)}</div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4 text-right">
                                                    <div className="hidden sm:block">
                                                        {entry.type === 'Delivery Ticket' && <Badge variant="secondary">Ticket #{entry.ticketNumber}</Badge>}
                                                        {entry.type === 'Field Book' && <Badge variant="outline">{entry.entryType}</Badge>}
                                                    </div>
                                                    <Button variant="ghost" size="sm">View</Button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </TabsContent>
                                {/* Other tab contents could be added here for filtered views */}
                            </Tabs>
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Project Health</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <div className="text-sm text-muted-foreground">Last Activity</div>
                                    <div className="font-medium">{entries.length > 0 ? formatDateSafe(entries[0].updatedAt) : 'None'}</div>
                                </div>
                                <div>
                                    <div className="text-sm text-muted-foreground">Tickets Logged</div>
                                    <div className="font-medium">{categorizedEntries['Delivery Ticket']?.length || 0}</div>
                                </div>
                                <div>
                                    <div className="text-sm text-muted-foreground">Field Books</div>
                                    <div className="font-medium">{categorizedEntries['Field Book']?.length || 0}</div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
