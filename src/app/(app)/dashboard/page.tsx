'use client';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IndianRupee, Ticket, TrendingUp, Loader2, AlertCircle, Send } from 'lucide-react';
import { useSeries } from '@/context/SeriesContext';
import { useInvoices, type StoredInvoice } from '@/context/InvoiceContext';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { PaymentReminderDialog } from '@/components/PaymentReminderDialog';

export default function DashboardPage() {
  const { tickets, isLoading: isSeriesLoading } = useSeries();
  const { invoices, isLoading: isInvoicesLoading } = useInvoices();
  const [selectedInvoice, setSelectedInvoice] = useState<StoredInvoice | null>(null);


  const isLoading = isSeriesLoading || isInvoicesLoading;

  const kpiData = useMemo(() => {
    const soldTickets = tickets.filter(t => t.status === 'sold' || (t.initialSeats && t.seats < t.initialSeats));
    const totalSales = soldTickets.reduce((acc, t) => {
        const seatsSold = (t.initialSeats || 0) - t.seats;
        return acc + (seatsSold * t.sellingPrice);
    }, 0);
    const ticketsSoldCount = soldTickets.reduce((acc, t) => acc + ((t.initialSeats || 0) - t.seats), 0);
    const totalProfit = soldTickets.reduce((acc, t) => {
         const seatsSold = (t.initialSeats || 0) - t.seats;
        return acc + (seatsSold * (t.sellingPrice - t.costPrice));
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
  }, [tickets]);

  const overdueInvoices = useMemo(() => {
    return invoices
        .filter(inv => inv.status === 'overdue' || (inv.status === 'partially-paid' && inv.dueDate && new Date(inv.dueDate) < new Date()))
        .sort((a,b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
  }, [invoices]);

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
    const sortedInvoices = [...invoices].sort((a, b) => new Date(a.invoiceDate).getTime() - new Date(b.invoiceDate).getTime());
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
      )}

      {!isLoading && (
         <Card className="mt-6">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-destructive" />
                    Payments Due
                </CardTitle>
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
                                        Due {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'N/A'}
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
