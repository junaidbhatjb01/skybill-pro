'use client';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { IndianRupee, Ticket, TrendingUp, Loader2, AlertCircle, Send, Briefcase, FileText, PlusCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { PaymentReminderDialog } from '@/components/PaymentReminderDialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useAuth, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { StoredInvoice } from '@/lib/schemas'

export default function DashboardPage() {
  const firestore = useFirestore();
  const { user } = useAuth();

  const ticketsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/air_tickets`);
  }, [firestore, user]);
  const { data: tickets, isLoading: ticketsLoading } = useCollection(ticketsQuery);

  const invoicesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/invoices`);
  }, [firestore, user]);
  const { data: invoices, isLoading: invoicesLoading } = useCollection(invoicesQuery);

  const bookingsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/bookings`);
  }, [firestore, user]);
  const { data: bookings, isLoading: bookingsLoading } = useCollection(bookingsQuery);
  
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);

  const isLoading = ticketsLoading || invoicesLoading || bookingsLoading;

  const kpiData = useMemo(() => {
    if (!tickets || !bookings) return [];
    
    // Calculate total sales from all bookings
    const totalSales = bookings.reduce((acc, booking) => {
        const ticket = tickets.find(t => t.id === booking.ticketId);
        if (ticket) {
            return acc + (booking.passengers.length * ticket.sellingPrice);
        }
        return acc;
    }, 0);

    // Calculate total tickets sold from all bookings
    const ticketsSoldCount = bookings.reduce((acc, booking) => acc + booking.passengers.length, 0);
    
    // Calculate total profit from all bookings
    const totalProfit = bookings.reduce((acc, booking) => {
        const ticket = tickets.find(t => t.id === booking.ticketId);
        if (ticket) {
            const profitPerTicket = ticket.sellingPrice - ticket.costPrice;
            return acc + (booking.passengers.length * profitPerTicket);
        }
        return acc;
    }, 0);


    return [
      {
        title: 'Total Sales',
        value: `₹${totalSales.toLocaleString('en-IN')}`,
        icon: IndianRupee,
        description: 'Total revenue from all sales.',
      },
      {
        title: 'Tickets Sold',
        value: ticketsSoldCount,
        icon: Ticket,
        description: 'Total number of tickets sold.',
      },
      {
        title: 'Total Profit',
        value: `₹${totalProfit.toLocaleString('en-IN')}`,
        icon: TrendingUp,
        description: 'Total profit generated.',
      },
    ];
  }, [tickets, bookings]);

  const overdueInvoices = useMemo(() => {
    if (!invoices) return [];
    return invoices
        .filter(inv => inv.status === 'overdue' || (inv.status === 'partially-paid' && inv.dueDate && inv.dueDate.toDate() < new Date()))
        .sort((a,b) => a.dueDate.toDate().getTime() - b.dueDate.toDate().getTime());
  }, [invoices]);
  
  const recentInvoices = useMemo(() => invoices?.slice(0, 5) || [], [invoices]);
  const recentBookings = useMemo(() => bookings?.slice(0, 5) || [], [bookings]);
  const recentTickets = useMemo(() => tickets?.slice(0, 5) || [], [tickets]);


  const calculateAmountDue = (invoice: StoredInvoice) => {
    const subtotal = invoice.items.reduce((acc, item) => acc + item.amount, 0);
    const igstAmount = subtotal * (invoice.igst || 0) / 100;
    const cgstAmount = subtotal * (invoice.cgst || 0) / 100;
    const sgstAmount = subtotal * (invoice.sgst || 0) / 100;
    const total = subtotal + igstAmount + cgstAmount + sgstAmount;
    const paid = invoice.amountPaid || 0;
    return total - paid;
  }
  
  const getInvoiceNumber = (invoiceId: string) => {
    if (!invoices) return '';
    const sortedInvoices = [...invoices].sort((a, b) => a.invoiceDate.toDate().getTime() - b.invoiceDate.toDate().getTime());
    const index = sortedInvoices.findIndex(i => i.id === invoiceId);
    return `INV-${String(index + 1).padStart(4, '0')}`;
  }


  return (
    <div>
      <PageHeader title="Dashboard" description="Here's a summary of your agency's performance." />
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {kpiData.map((kpi) => (
                <Card key={kpi.title}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{kpi.title}</CardTitle>
                    <kpi.icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{kpi.value}</div>
                    <p className="text-xs text-muted-foreground">{kpi.description}</p>
                </CardContent>
                </Card>
            ))}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <AlertCircle className="h-5 w-5 text-destructive" />
                            Payments Due
                        </CardTitle>
                        <CardDescription>A list of invoices that are overdue or partially paid.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {overdueInvoices.length > 0 ? (
                            <div className="space-y-4">
                                {overdueInvoices.map(invoice => (
                                    <div key={invoice.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                        <div>
                                            <p className="font-medium">{invoice.customer}</p>
                                            <Link href={`/invoices/${invoice.id}`} className="text-sm text-primary hover:underline">
                                                {getInvoiceNumber(invoice.id)}
                                            </Link>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-destructive">₹{calculateAmountDue(invoice).toLocaleString('en-IN')}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Due {invoice.dueDate ? invoice.dueDate.toDate().toLocaleDateString() : 'N/A'}
                                            </p>
                                        </div>
                                        <div className="ml-4">
                                            <button
                                                onClick={() => setSelectedInvoice(invoice)}
                                                className={cn(
                                                    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
                                                    'h-9 px-3',
                                                    'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                                                )}
                                            >
                                                <Send className="h-4 w-4" />
                                                <span>Reminder</span>
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-muted-foreground">
                                <p>No overdue payments. Great job!</p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Recent Activity</CardTitle>
                        <CardDescription>A snapshot of the latest entries in your system.</CardDescription>
                    </CardHeader>
                    <CardContent>
                       <Tabs defaultValue="invoices">
                          <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="invoices"><FileText className="mr-2 h-4 w-4"/>Invoices</TabsTrigger>
                            <TabsTrigger value="bookings"><Briefcase className="mr-2 h-4 w-4"/>Bookings</TabsTrigger>
                            <TabsTrigger value="tickets"><Ticket className="mr-2 h-4 w-4"/>Tickets</TabsTrigger>
                          </TabsList>
                          <TabsContent value="invoices" className="mt-4">
                            {recentInvoices.length > 0 ? (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Invoice #</TableHead>
                                            <TableHead>Customer</TableHead>
                                            <TableHead>Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                    {recentInvoices.map(invoice => (
                                        <TableRow key={invoice.id}>
                                            <TableCell>
                                                 <Link href={`/invoices/${invoice.id}`} className="font-medium text-primary hover:underline">
                                                    {getInvoiceNumber(invoice.id)}
                                                </Link>
                                            </TableCell>
                                            <TableCell>{invoice.customer}</TableCell>
                                            <TableCell>
                                                <Badge variant={invoice.status === 'paid' ? 'default' : invoice.status === 'overdue' ? 'destructive' : 'outline'}>{invoice.status}</Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    </TableBody>
                                </Table>
                            ): (
                                <div className="text-center py-8 text-muted-foreground">No invoices yet.</div>
                            )}
                          </TabsContent>
                           <TabsContent value="bookings" className="mt-4">
                                {recentBookings.length > 0 ? (
                                     <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Booking ID</TableHead>
                                                <TableHead>Lead Passenger</TableHead>
                                                <TableHead>Date</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                        {recentBookings.map((booking: any) => (
                                            <TableRow key={booking.id}>
                                                <TableCell>
                                                    <Link href={`/bookings/${booking.id}`} className="font-medium text-primary hover:underline">
                                                        {booking.id.slice(0,8).toUpperCase()}
                                                    </Link>
                                                </TableCell>
                                                <TableCell>{booking.passengers[0].name}</TableCell>
                                                <TableCell>{booking.bookingDate.toDate().toLocaleDateString()}</TableCell>
                                            </TableRow>
                                        ))}
                                        </TableBody>
                                    </Table>
                                ) : (
                                    <div className="text-center py-8 text-muted-foreground">No bookings yet.</div>
                                )}
                           </TabsContent>
                           <TabsContent value="tickets" className="mt-4">
                                 {recentTickets.length > 0 ? (
                                     <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Airline</TableHead>
                                                <TableHead>Sector</TableHead>
                                                <TableHead>Seats</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                        {recentTickets.map(ticket => (
                                            <TableRow key={ticket.id}>
                                                <TableCell>
                                                    <Link href={`/airfare/${ticket.id}`} className="font-medium text-primary hover:underline">
                                                        {ticket.airline}
                                                    </Link>
                                                </TableCell>
                                                <TableCell>{ticket.sector}</TableCell>
                                                <TableCell>{ticket.seats}</TableCell>
                                            </TableRow>
                                        ))}
                                        </TableBody>
                                    </Table>
                                 ) : (
                                     <div className="text-center py-8 text-muted-foreground">No tickets added yet.</div>
                                 )}
                           </TabsContent>
                       </Tabs>
                    </CardContent>
                </Card>
            </div>
        </div>
      )}

       {selectedInvoice && (
        <PaymentReminderDialog
          invoice={selectedInvoice}
          invoiceNumber={getInvoiceNumber(selectedInvoice.id)}
          amountDue={calculateAmountDue(selectedInvoice)}
          open={!!selectedInvoice}
          onOpenChange={(isOpen) => !isOpen && setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
