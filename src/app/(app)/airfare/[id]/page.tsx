'use client';

import { useParams, useRouter } from 'next/navigation';
import { useAirfare } from '@/context/AirfareContext';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash } from 'lucide-react';

export default function TicketDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { tickets } = useAirfare();
  const id = Number(params.id);
  const ticket = tickets[id];

  if (!ticket) {
    return (
      <div>
        <PageHeader title="Ticket Not Found" description="The requested ticket could not be found." />
        <Button variant="outline" onClick={() => router.push('/airfare')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Airfare
        </Button>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Ticket Details" description={`Information for ticket #${ticket.ticketNumber}`}>
         <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
            <Button>
                <Edit className="mr-2 h-4 w-4" />
                Edit
            </Button>
             <Button variant="destructive">
                <Trash className="mr-2 h-4 w-4" />
                Delete
            </Button>
        </div>
      </PageHeader>
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <div className="flex justify-between items-start">
             <div>
                <CardTitle>{ticket.airline}</CardTitle>
                <CardDescription>Ticket #{ticket.ticketNumber}</CardDescription>
             </div>
             <Badge variant={ticket.status === 'available' ? 'default' : ticket.status === 'sold' ? 'secondary' : 'outline'} className="text-base">
                {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Purchase Date</p>
                <p>{new Date(ticket.purchaseDate).toLocaleDateString()}</p>
            </div>
             <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Cost Price</p>
                <p>₹{ticket.costPrice.toLocaleString('en-IN')}</p>
            </div>
             <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Selling Price</p>
                <p>₹{ticket.sellingPrice.toLocaleString('en-IN')}</p>
            </div>
             <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Profit/Loss</p>
                <p className={ticket.sellingPrice - ticket.costPrice >= 0 ? 'text-green-600' : 'text-red-600'}>
                    ₹{(ticket.sellingPrice - ticket.costPrice).toLocaleString('en-IN')}
                </p>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
