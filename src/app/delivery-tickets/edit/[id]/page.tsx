"use client";
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import AppLayout from '@/components/layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, Save, Trash2, ExternalLink } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { getDeliveryTicketById, updateDeliveryTicket } from '@/services/firestoreService';
import type { DeliveryTicketDocument } from '@/types/forms';

export default function EditDeliveryTicketPage() {
    const { id } = useParams();
    const router = useRouter();
    const { tenantId, isLoading: isAuthLoading } = useAuth();
    const { toast } = useToast();

    const [ticket, setTicket] = useState<DeliveryTicketDocument | null>(null);
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form fields
    const [ticketNumber, setTicketNumber] = useState('');
    const [tons, setTons] = useState('');
    const [reportDate, setReportDate] = useState('');

    useEffect(() => {
        const fetchTicket = async () => {
            if (isAuthLoading || !tenantId || !id) return;

            setLoading(true);
            try {
                const data = await getDeliveryTicketById(id as string);
                if (data) {
                    setTicket(data);
                    setTicketNumber(data.ticketNumber);
                    setTons(data.tons);
                    setReportDate(data.reportDate);
                } else {
                    toast({ variant: "destructive", title: "Error", description: "Ticket not found." });
                    router.push('/dashboard');
                }
            } catch (err) {
                console.error("Error fetching ticket:", err);
                toast({ variant: "destructive", title: "Error", description: "Failed to load ticket details." });
            } finally {
                setLoading(false);
            }
        };

        fetchTicket();
    }, [tenantId, isAuthLoading, id, router, toast]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!ticket || isSubmitting) return;

        setIsSubmitting(true);
        try {
            await updateDeliveryTicket(ticket.id, {
                ticketNumber,
                tons,
                reportDate
            });
            toast({ title: "Success", description: "Ticket updated successfully." });
        } catch (err) {
            console.error("Error updating ticket:", err);
            toast({ variant: "destructive", title: "Error", description: "Failed to update ticket." });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) {
        return (
            <AppLayout>
                <div className="flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    <p className="mt-4 text-muted-foreground">Loading ticket details...</p>
                </div>
            </AppLayout>
        );
    }

    if (!ticket) return null;

    return (
        <AppLayout>
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <h1 className="text-2xl font-bold tracking-tight">Edit Delivery Ticket</h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Ticket Details</CardTitle>
                            <CardDescription>Update ticket information for {ticket.projectName}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="space-y-2">
                                    <Label>Project Name</Label>
                                    <Input value={ticket.projectName} disabled className="bg-muted" />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="ticketNumber">Ticket #</Label>
                                        <Input 
                                            id="ticketNumber" 
                                            value={ticketNumber} 
                                            onChange={(e) => setTicketNumber(e.target.value)} 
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

                                <div className="flex gap-4 pt-4">
                                    <Button 
                                        type="submit" 
                                        className="flex-1"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? (
                                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                                        ) : (
                                            <><Save className="mr-2 h-4 w-4" /> Save Changes</>
                                        )}
                                    </Button>
                                    <Button 
                                        type="button" 
                                        variant="outline"
                                        className="text-destructive hover:bg-destructive/10"
                                        onClick={() => {
                                            // Handle delete logic if needed
                                            toast({ title: "Note", description: "Delete functionality not yet implemented." });
                                        }}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex justify-between items-center">
                                <CardTitle>Ticket Image</CardTitle>
                                <Button variant="ghost" size="sm" onClick={() => window.open(ticket.imageUrl, '_blank')}>
                                    <ExternalLink className="h-4 w-4 mr-1" /> Full View
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="aspect-[3/4] rounded-lg overflow-hidden border bg-muted">
                                <img 
                                    src={ticket.imageUrl} 
                                    alt="Delivery Ticket" 
                                    className="w-full h-full object-contain"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
