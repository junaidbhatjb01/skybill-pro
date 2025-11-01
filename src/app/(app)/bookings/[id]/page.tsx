'use client';

import { useParams, useRouter } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { AppLogo } from '@/components/app-logo';
import { ArrowLeft, Download, PlaneTakeoff, Printer, Share2 } from 'lucide-react';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useMemo } from 'react';

export default function BookingDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useAuth();

  const id = params.id as string;
  const agencyId = user?.uid;

  const bookingRef = useMemoFirebase(() => {
    if (!agencyId || !id) return null;
    return doc(firestore, `agencies/${agencyId}/bookings/${id}`);
  }, [firestore, agencyId, id]);

  const { data: booking, isLoading } = useDoc(bookingRef);

  // We need to fetch the ticket separately
  const ticketRef = useMemoFirebase(() => {
    if (!booking?.ticketId || !agencyId) return null;
    return doc(firestore, `agencies/${agencyId}/air_tickets/${booking.ticketId}`);
  }, [firestore, agencyId, booking?.ticketId]);

  const { data: ticket } = useDoc(ticketRef);


  if (isLoading || !booking || !ticket) {
    return (
      <div>
        <PageHeader title="Loading..." description="Please wait while we fetch the booking details." />
      </div>
    );
  }

  const { passengers, searchData } = booking;
  
  const handlePrint = () => {
    window.print();
  }

  const handleDownload = () => {
    const ticketElement = document.getElementById('ticket-to-print');
    if (ticketElement) {
      html2canvas(ticketElement, { scale: 2 }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'px',
          format: [canvas.width, canvas.height]
        });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`ticket-${ticket.ticketNumber}.pdf`);
      });
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: `Your Flight Ticket: ${ticket.airline} ${ticket.ticketNumber}`,
      text: `E-Ticket for ${passengers.length} passenger(s) on flight ${ticket.airline} ${ticket.ticketNumber} from ${searchData.departureCity} to ${searchData.arrivalCity}.`,
      url: window.location.href,
    };

    if (navigator.share && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        toast({ title: 'Ticket shared successfully!' });
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error sharing ticket',
          description: 'There was an issue trying to share the ticket.',
        });
      }
    } else {
      toast({
        variant: 'destructive',
        title: 'Sharing not supported',
        description: 'Your browser does not support the Web Share API.',
      });
    }
  };
  
  const importantInfo = [
    "You must web check-in on the airline website and obtain a boarding pass.",
    "Reach the terminal at least 2 hours prior to the departure for domestic flight and 4 hours prior to the departure of international flight.",
    "For departure terminal please check with the airline first.",
    "Date & Time is calculated based on the local time of the city/destination.",
    "Use the Airline PNR for all Correspondence directly with the Airline.",
    "For rescheduling/cancellation within 4 hours of the departure time contact the airline directly.",
    "Your ability to travel is at the sole discretion of the airport authorities and we shall not be held responsible.",
  ];


  return (
    <div className="print-container">
      <PageHeader title={`Booking #${booking.id.slice(0, 8).toUpperCase()}`} description="View your confirmed booking details.">
         <div className="flex items-center gap-2 no-print">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
             <Button onClick={handlePrint}>
              <Printer className="mr-2 h-4 w-4"/> Print
            </Button>
            <Button variant="outline" onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4"/> Download
            </Button>
              <Button variant="outline" onClick={handleShare}>
              <Share2 className="mr-2 h-4 w-4"/> Share
            </Button>
        </div>
      </PageHeader>
      
        <Card className="max-w-3xl mx-auto text-left bg-background/50 shadow-lg border" id="ticket-to-print">
            <CardHeader className="bg-muted/30">
                <div className="flex justify-between items-center">
                <AppLogo />
                <p className="text-sm text-muted-foreground">E-Ticket</p>
                </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
                <div className="flex justify-between items-baseline">
                    <div>
                        <p className="text-sm text-muted-foreground">Airline</p>
                        <p className="text-xl font-bold text-primary">{ticket.airline}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-muted-foreground">Ticket Number</p>
                        <p className="font-mono text-muted-foreground">{ticket.ticketNumber}</p>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-4 items-center text-center">
                    <div>
                        <p className="text-2xl font-bold">{ticket.departureTime}</p>
                        <p className="text-lg">{searchData.departureCity.toUpperCase()}</p>
                    </div>
                        <div className="flex justify-center items-center">
                        <Separator className="w-1/4" /><PlaneTakeoff className="h-6 w-6 text-muted-foreground mx-2" /><Separator className="w-1/4" />
                    </div>
                    <div className="text-center">
                        <p className="text-2xl font-bold">{ticket.arrivalTime}</p>
                        <p className="text-lg">{searchData.arrivalCity.toUpperCase()}</p>
                    </div>
                </div>
                
                <Separator />

                <div>
                    <h4 className="font-semibold mb-2">Passengers</h4>
                    <div className="space-y-2">
                    {passengers.map((p: any, i: number) => (
                            <div key={i} className="text-sm">
                            <p><span className="font-medium">{p.name}</span> ({p.email}, {p.contact})</p>
                            </div>
                    ))}
                    </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                    <p className="text-sm text-muted-foreground">Date</p>
                    <p className="font-semibold">{format(new Date(searchData.departureDate.seconds * 1000), 'PPP')}</p>
                    </div>
                    <div>
                    <p className="text-sm text-muted-foreground">Passengers</p>
                    <p className="font-semibold">{passengers.length}</p>
                    </div>
                    <div className="text-right">
                    <p className="text-sm text-muted-foreground">Total Price</p>
                    <p className="font-bold text-lg text-primary">₹{(ticket.sellingPrice * passengers.length).toLocaleString('en-IN')}</p>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="p-6 bg-muted/20">
                <div className="w-full">
                    <h3 className="font-semibold text-sm mb-2">Important Information</h3>
                    <ol className="list-decimal list-inside text-xs text-muted-foreground space-y-1">
                        {importantInfo.map((info, index) => <li key={index}>{info}</li>)}
                    </ol>
                </div>
            </CardFooter>
        </Card>
    </div>
  );
}
