"use client";
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { saveDeliveryTicket } from '@/services/firestoreService';
import { uploadFile } from '@/services/storageService';
import { TicketScanner } from '@/components/TicketScanner/TicketScanner';

function NewDeliveryTicketForm() {
    const searchParams = useSearchParams();
    const initialProjectName = searchParams.get('projectName') || '';
    const router = useRouter();
    const { tenantId, isLoading: isAuthLoading } = useAuth();
    const { toast } = useToast();

    const [projectName, setProjectName] = useState(initialProjectName);
    const [ticketNumber, setTicketNumber] = useState('');
    const [tons, setTons] = useState('');
    const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
    const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showScanner, setShowScanner] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!tenantId) return;
        if (!projectName || !ticketNumber || !capturedBlob) {
            toast({ variant: "destructive", title: "Error", description: "Project name, ticket number, and a photo are required." });
            return;
        }

        setIsSubmitting(true);
        try {
            // 1. Upload Image
            const fileName = `tickets/${tenantId}/${projectName}/${Date.now()}-${ticketNumber}.jpg`;
            const { url, path } = await uploadFile(capturedBlob, fileName);

            // 2. Save to Firestore
            await saveDeliveryTicket({
                projectName,
                ticketNumber,
                tons,
                reportDate,
                imageUrl: url,
                storagePath: path,
            }, tenantId);

            toast({ title: "Success", description: "Delivery ticket saved successfully." });
            router.push(`/dashboard/project/${encodeURIComponent(projectName)}`);
        } catch (err) {
            console.error("Error saving delivery ticket:", err);
            toast({ variant: "destructive", title: "Error", description: "Failed to save delivery ticket." });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (showScanner) {
        return (
            <div className="fixed inset-0 z-50 bg-background flex flex-col p-4">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Scan Delivery Ticket</h2>
                    <Button variant="ghost" onClick={() => setShowScanner(false)}>Close</Button>
                </div>
                <div className="flex-1 flex items-center justify-center">
                    <TicketScanner 
                        onCapture={(blob) => {
                            setCapturedBlob(blob);
                            setShowScanner(false);
                        }}
                        onCancel={() => setShowScanner(false)}
                    />
                </div>
            </div>
        );
    }

    return (
        <Card className="max-w-xl mx-auto">
            <CardHeader>
                <CardTitle>New Delivery Ticket</CardTitle>
                <CardDescription>Capture and attach a delivery ticket to {projectName || 'a project'}.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="projectName">Project Name</Label>
                        <Input 
                            id="projectName" 
                            value={projectName} 
                            onChange={(e) => setProjectName(e.target.value)} 
                            placeholder="Enter project name..."
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="ticketNumber">Ticket #</Label>
                            <Input 
                                id="ticketNumber" 
                                value={ticketNumber} 
                                onChange={(e) => setTicketNumber(e.target.value)} 
                                placeholder="000000"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="tons">Tons</Label>
                            <Input 
                                id="tons" 
                                type="number"
                                step="0.01"
                                value={tons} 
                                onChange={(e) => setTons(e.target.value)} 
                                placeholder="0.00"
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="reportDate">Date</Label>
                        <Input 
                            id="reportDate" 
                            type="date"
                            value={reportDate} 
                            onChange={(e) => setReportDate(e.target.value)} 
                            required
                        />
                    </div>

                    <div className="space-y-4">
                        <Label>Ticket Photo</Label>
                        {capturedBlob ? (
                            <div className="relative aspect-video rounded-lg overflow-hidden border">
                                <img 
                                    src={URL.createObjectURL(capturedBlob)} 
                                    alt="Captured" 
                                    className="w-full h-full object-contain"
                                />
                                <Button 
                                    type="button"
                                    variant="secondary" 
                                    size="sm"
                                    className="absolute bottom-2 right-2"
                                    onClick={() => setShowScanner(true)}
                                >
                                    Retake Photo
                                </Button>
                            </div>
                        ) : (
                            <Button 
                                type="button"
                                variant="outline" 
                                className="w-full h-32 border-dashed flex flex-col gap-2"
                                onClick={() => setShowScanner(true)}
                            >
                                <div className="p-2 bg-primary/10 rounded-full text-primary">
                                    <Save className="h-6 w-6" />
                                </div>
                                Scan Ticket Image
                            </Button>
                        )}
                    </div>

                    <div className="flex gap-4 pt-4">
                        <Button 
                            type="button" 
                            variant="ghost" 
                            className="flex-1"
                            onClick={() => router.back()}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button 
                            type="submit" 
                            className="flex-1"
                            disabled={isSubmitting || !capturedBlob}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="mr-2 h-4 w-4" />
                                    Save Ticket
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

export default function NewDeliveryTicketPage() {
    return (
        <AppLayout>
            <Suspense fallback={
                <div className="flex justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            }>
                <div className="space-y-6">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <h1 className="text-2xl font-bold tracking-tight">Delivery Tickets</h1>
                    </div>
                    <NewDeliveryTicketForm />
                </div>
            </Suspense>
        </AppLayout>
    );
}
