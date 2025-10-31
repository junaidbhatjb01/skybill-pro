'use client';

import { useParams, useRouter } from 'next/navigation';
import { useAirfare } from '@/context/AirfareContext';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash, PlaneTakeoff, Clock, Users, IndianRupee, Calendar } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

export default function TicketDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { tickets } = useAirfare();
  // The ID from the URL is the ticket number (URL-decoded)
  const id = decodeURIComponent(params.id as string);
  const ticket = tickets.find(t => t.id === id);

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

  const profitLoss = ticket.sellingPrice - ticket.costPrice;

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
      <Card className="max-w-3xl mx-auto">
        <CardHeader>
          <div className="flex justify-between items-start">
             <div>
                <CardTitle className="text-2xl">{ticket.airline}</CardTitle>
                <CardDescription>Ticket #{ticket.ticketNumber}</CardDescription>
             </div>
             <Badge variant={ticket.status === 'available' ? 'default' : ticket.status === 'sold' ? 'secondary' : 'outline'} className="text-base">
                {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div className="flex flex-col items-center gap-2">
                    <PlaneTakeoff className="h-8 w-8 text-primary" />
                    <p className="font-semibold text-lg">{ticket.sector}</p>
                    <p className="text-sm text-muted-foreground">Sector</p>
                </div>
                 <div className="flex flex-col items-center gap-2">
                    <Clock className="h-8 w-8 text-primary" />
                    <p className="font-semibold text-lg">{ticket.departureTime} - {ticket.arrivalTime}</p>
                    <p className="text-sm text-muted-foreground">Timings</p>
                </div>
                 <div className="flex flex-col items-center gap-2">
                    <Users className="h-8 w-8 text-primary" />
                    <p className="font-semibold text-lg">{ticket.seats}</p>
                    <p className="text-sm text-muted-foreground">Available Seats</p>
                </div>
            </div>
            <Separator />
            <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-center gap-4">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">Purchase Date</p>
                        <p>{new Date(ticket.purchaseDate).toLocaleDateString()}</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <IndianRupee className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">Cost Price</p>
                        <p>₹{ticket.costPrice.toLocaleString('en-IN')}</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                     <IndianRupee className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">Selling Price</p>
                        <p>₹{ticket.sellingPrice.toLocaleString('en-IN')}</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                     <IndianRupee className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-sm text-muted-foreground">Profit/Loss</p>
                        <p className={profitLoss >= 0 ? 'text-green-600' : 'text-red-600'}>
                            ₹{Math.abs(profitLoss).toLocaleString('en-IN')}
                        </p>
                    </div>
                </div>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
