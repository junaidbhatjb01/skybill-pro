'use client';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IndianRupee, Ticket, TrendingUp, Loader2 } from 'lucide-react';
import { useSeries } from '@/context/SeriesContext';
import { useMemo } from 'react';

export default function DashboardPage() {
  const { tickets, isLoading } = useSeries();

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
    </div>
  );
}
