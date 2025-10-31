import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, File as FileIcon, BarChart2 } from 'lucide-react';

export default function ReportsPage() {
  return (
    <div>
      <PageHeader title="Reports" description="Generate and export sales and profit/loss reports." />
      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Generate Report</CardTitle>
            <CardDescription>Select a report type and time range.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <Select>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Report Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
              <Button>Generate</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profit/Loss Summary</CardTitle>
            <CardDescription>Report for: [Selected Period]</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center h-48 border-2 border-dashed rounded-lg">
              <BarChart2 className="h-12 w-12 text-muted-foreground" />
              <p className="mt-4 text-muted-foreground">Generate a report to see summary</p>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline">
                <FileIcon className="mr-2 h-4 w-4" />
                Export as PDF
              </Button>
              <Button variant="outline">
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
