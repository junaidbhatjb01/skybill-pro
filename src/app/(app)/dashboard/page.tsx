import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { IndianRupee, Ticket, TrendingUp } from 'lucide-react';

const kpiData = [
  {
    title: 'Total Sales',
    value: '₹0',
    icon: IndianRupee,
    description: 'Total revenue from all sales.',
  },
  {
    title: 'Tickets Sold',
    value: '0',
    icon: Ticket,
    description: 'Total number of tickets sold.',
  },
  {
    title: 'Total Profit',
    value: '₹0',
    icon: TrendingUp,
    description: 'Total profit generated.',
  },
];

export default function DashboardPage() {
  return (
    <div>
      <PageHeader title="Dashboard" description="Here's a summary of your agency's performance." />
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
    </div>
  );
}
