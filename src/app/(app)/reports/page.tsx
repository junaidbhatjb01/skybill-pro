'use client';

import { useState, useMemo } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, File as FileIcon, BarChart2, Loader2 } from 'lucide-react';
import { useAuth, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { endOfDay, startOfDay, startOfMonth, endOfMonth, startOfYear, endOfYear, format } from 'date-fns';
import { collection } from 'firebase/firestore';

type ReportType = 'daily' | 'monthly' | 'yearly' | 'custom';
type ReportData = {
  totalSales: number;
  totalCost: number;
  totalExpenses: number;
  totalProfit: number;
  period: string;
} | null;

export default function ReportsPage() {
  const firestore = useFirestore();
  const { user } = useAuth();

  const bookingsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/bookings`);
  }, [firestore, user]);
  const { data: bookings } = useCollection(bookingsQuery);
  
  const ticketsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/air_tickets`);
  }, [firestore, user]);
  const { data: tickets } = useCollection(ticketsQuery);

  const expensesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/expenses`);
  }, [firestore, user]);
  const { data: expenses } = useCollection(expensesQuery);

  const [reportType, setReportType] = useState<ReportType>('monthly');
  const [reportData, setReportData] = useState<ReportData>(null);
  const [isLoading, setIsLoading] = useState(false);

  const generateReport = () => {
    setIsLoading(true);
    setReportData(null);

    const now = new Date();
    let startDate: Date;
    let endDate: Date;
    let period: string;

    switch (reportType) {
      case 'daily':
        startDate = startOfDay(now);
        endDate = endOfDay(now);
        period = format(now, 'do MMMM yyyy');
        break;
      case 'monthly':
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
        period = format(now, 'MMMM yyyy');
        break;
      case 'yearly':
        startDate = startOfYear(now);
        endDate = endOfYear(now);
        period = format(now, 'yyyy');
        break;
      default:
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
        period = format(now, 'MMMM yyyy');
    }

    const relevantBookings = bookings?.filter(b => {
        const bookingDate = b.bookingDate.toDate();
        return bookingDate >= startDate && bookingDate <= endDate;
    }) || [];
    
    const relevantExpenses = expenses?.filter(e => {
        const expenseDate = e.expenseDate.toDate();
        return expenseDate >= startDate && expenseDate <= endDate;
    }) || [];

    let totalSales = 0;
    let totalCost = 0;
    
    relevantBookings.forEach(booking => {
        const ticket = tickets?.find(t => t.id === booking.ticketId);
        if (ticket) {
            const seatsSold = booking.passengers.length;
            totalSales += seatsSold * ticket.sellingPrice;
            totalCost += seatsSold * ticket.costPrice;
        }
    });

    const totalExpenses = relevantExpenses.reduce((acc, curr) => acc + curr.amount, 0);
    const totalProfit = totalSales - totalCost - totalExpenses;
    
    setTimeout(() => {
        setReportData({
            totalSales,
            totalCost,
            totalExpenses,
            totalProfit,
            period,
        });
        setIsLoading(false);
    }, 1000);
  };
  

  return (
    <div>
      <PageHeader title="Reports" description="Generate and export sales and profit/loss reports." />
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Generate Report</CardTitle>
            <CardDescription>Select a report type to generate a summary.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <Select onValueChange={(value: ReportType) => setReportType(value)} defaultValue={reportType}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Report Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={generateReport} disabled={isLoading}>
                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                Generate
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profit/Loss Summary</CardTitle>
            <CardDescription>
                {reportData ? `Report for: ${reportData.period}` : 'Generate a report to see the summary'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
                 <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed rounded-lg">
                    <Loader2 className="h-12 w-12 text-muted-foreground animate-spin" />
                    <p className="mt-4 text-muted-foreground">Generating your report...</p>
                </div>
            ) : reportData ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
                    <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Total Sales</p>
                        <p className="text-2xl font-bold">₹{reportData.totalSales.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Total Expenses</p>
                        <p className="text-2xl font-bold">₹{reportData.totalExpenses.toLocaleString('en-IN')}</p>
                    </div>
                     <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">Gross Profit (Sales - Cost)</p>
                        <p className="text-2xl font-bold">₹{(reportData.totalSales - reportData.totalCost).toLocaleString('en-IN')}</p>
                    </div>
                    <div className="p-4 rounded-lg bg-card border">
                        <p className="text-sm text-muted-foreground">Net Profit/Loss</p>
                        <p className={`text-2xl font-bold ${reportData.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            ₹{reportData.totalProfit.toLocaleString('en-IN')}
                        </p>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed rounded-lg">
                    <BarChart2 className="h-12 w-12 text-muted-foreground" />
                    <p className="mt-4 text-muted-foreground">Your report summary will appear here</p>
                </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" disabled={!reportData}>
                <FileIcon className="mr-2 h-4 w-4" />
                Export as PDF
              </Button>
              <Button variant="outline" disabled={!reportData}>
                <Download className="mr-2 h-4 w-4" />
                Export as Excel
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
