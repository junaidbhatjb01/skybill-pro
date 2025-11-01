'use client';

import { useParams, useRouter } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Trash, PlaneTakeoff, Clock, Users, IndianRupee, Calendar, Printer, Download, Share2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { AppLogo } from '@/components/app-logo';
import Image from 'next/image';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { deleteDocumentNonBlocking } from '@/firebase';
import { useMemo } from 'react';
import Link from 'next/link';

export default function TicketDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { user } = useAuth();
  const firestore = useFirestore();

  const id = decodeURIComponent(params.id as string);
  const agencyId = user?.uid;

  const ticketRef = useMemoFirebase(() => {
    if (!agencyId || !id) return null;
    return doc(firestore, `agencies/${agencyId}/air_tickets/${id}`);
  }, [firestore, agencyId, id]);

  const { data: ticket, isLoading } = useDoc(ticketRef);
  
  const staffQuery = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, `agencies/${user.uid}`);
  }, [firestore, user]);
  const { data: agencyUser } = useDoc(staffQuery);
  const currentUserIsAdmin = agencyUser?.role === 'admin';

  const agencyRef = useMemoFirebase(() => {
    if (!agencyId) return null;
    return doc(firestore, `agencies/${agencyId}`);
  }, [firestore, agencyId]);
  const { data: settings } = useDoc(agencyRef);


  if (isLoading) {
      return <div>Loading ticket...</div>
  }

  if (!ticket) {
    return (
      <div className="print-container">
        <PageHeader title="Ticket Not Found" description="The requested ticket could not be found." />
        <Button variant="outline" onClick={() => router.push('/airfare')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Airfare
        </Button>
      </div>
    );
  }
  
  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const ticketElement = document.getElementById('ticket-to-print');
    if (ticketElement) {
      html2canvas(ticketElement, { scale: 2, backgroundColor: null }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
          orientation: 'landscape',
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
      text: `E-Ticket for flight ${ticket.airline} ${ticket.ticketNumber} from ${ticket.sector.split('-')[0]} to ${ticket.sector.split('-')[1]}.`,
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
      navigator.clipboard.writeText(window.location.href).then(() => {
        toast({ title: 'Link Copied!', description: 'Ticket link copied to clipboard.' });
      }).catch(() => {
         toast({
          variant: 'destructive',
          title: 'Sharing not supported',
          description: 'Could not share or copy the link.',
        });
      });
    }
  };
  
  const handleDelete = () => {
    if (!ticketRef) return;
    deleteDocumentNonBlocking(ticketRef);
    toast({
        title: "Ticket Deleted",
        description: `Ticket #${ticket.ticketNumber} has been deleted.`
    });
    router.push('/airfare');
  }


  const profitLoss = ticket.sellingPrice - ticket.costPrice;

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
      <PageHeader title="Ticket Details" description={`Information for ticket #${ticket.ticketNumber}`} >
         <div className="flex items-center gap-2 no-print">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
            <Button variant="outline" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" />Print</Button>
            <Button variant="outline" onClick={handleDownload}><Download className="mr-2 h-4 w-4" />Download</Button>
            <Button variant="outline" onClick={handleShare}><Share2 className="mr-2 h-4 w-4" />Share</Button>
            {currentUserIsAdmin && (
            <>
            <Button asChild>
              <Link href={`/airfare/edit/${encodeURIComponent(id)}`}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Link>
            </Button>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                <Button variant="destructive"><Trash className="mr-2 h-4 w-4" />Delete</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete ticket #{ticket.ticketNumber}.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete}>
                    Continue
                    </AlertDialogAction>
                </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            </>
            )}
        </div>
      </PageHeader>
      
      <div id="ticket-to-print" className="max-w-4xl mx-auto font-sans rounded-lg shadow-lg bg-card text-card-foreground border">
        <div className="flex flex-col md:flex-row">
            <div className="w-full md:w-2/3 p-6 flex flex-col justify-between">
                <div>
                    <div className="flex justify-between items-center mb-4">
                        <AppLogo />
                         <Badge variant={ticket.status === 'available' ? 'default' : ticket.status === 'sold' ? 'secondary' : 'outline'} className="text-sm">
                           {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
                        </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                       <div>
                            <p className="text-xs text-muted-foreground">PASSENGER NAME</p>
                            <p className="font-semibold text-lg">TBD</p>
                        </div>
                        <div className="text-right">
                             <p className="text-xs text-muted-foreground">FLIGHT</p>
                            <p className="font-semibold text-lg">{ticket.airline}</p>
                        </div>
                         <div>
                            <p className="text-xs text-muted-foreground">DATE</p>
                            <p className="font-semibold">{new Date(ticket.purchaseDate.toDate()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs text-muted-foreground">TICKET NUMBER</p>
                            <p className="font-mono text-sm">{ticket.ticketNumber}</p>
                        </div>
                    </div>
                </div>

                <Separator className="my-6" />
                
                <div className="flex items-center justify-between text-center">
                    <div>
                        <p className="text-2xl font-bold">{ticket.sector.split('-')[0]}</p>
                        <p className="text-xs text-muted-foreground">FROM</p>
                    </div>
                     <div className="flex-1 flex justify-center items-center text-muted-foreground">
                       <Separator className="w-1/4" />
                       <PlaneTakeoff className="mx-4 h-6 w-6" />
                       <Separator className="w-1/4" />
                    </div>
                    <div>
                        <p className="text-2xl font-bold">{ticket.sector.split('-')[1]}</p>
                        <p className="text-xs text-muted-foreground">TO</p>
                    </div>
                </div>

                <Separator className="my-6" />

                <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                        <p className="text-xs text-muted-foreground">DEPARTURE</p>
                        <p className="font-semibold">{ticket.departureTime}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">ARRIVAL</p>
                        <p className="font-semibold">{ticket.arrivalTime}</p>
                    </div>
                     <div>
                        <p className="text-xs text-muted-foreground">SEAT</p>
                        <p className="font-semibold">--</p>
                    </div>
                </div>
            </div>

            <div className="w-full md:w-1/3 bg-muted/30 border-l border-dashed flex flex-col items-center justify-center p-6 text-center">
                 <div className="text-center">
                    <p className="text-lg font-semibold">{ticket.airline}</p>
                    <p className="text-sm text-muted-foreground">BOARDING PASS</p>
                </div>
                 <div className="my-4">
                     <p className="text-xs text-muted-foreground">SECTOR</p>
                    <p className="font-semibold text-2xl">{ticket.sector}</p>
                </div>
                {(settings?.qrCodeImage) ? (
                    <div className="bg-white p-2 rounded-md shadow-md my-4">
                        <Image 
                            src={settings.qrCodeImage}
                            alt="Payment QR Code"
                            width={120}
                            height={120}
                        />
                    </div>
                ) : (
                    <div className="bg-white p-2 rounded-md shadow-md my-4">
                        <Image 
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`TICKET:${ticket.ticketNumber},SECTOR:${ticket.sector},DATE:${ticket.purchaseDate}`)}`}
                            alt="Ticket QR Code"
                            width={120}
                            height={120}
                        />
                    </div>
                )}
                {settings?.bankName && (
                  <div className="text-xs mt-2 text-muted-foreground">
                    <p>{settings.bankName}</p>
                    <p>A/C: {settings.accountNumber}</p>
                  </div>
                )}
                <p className="text-xs font-mono text-muted-foreground mt-4">{ticket.id}</p>
            </div>
        </div>

        <div className="p-6 border-t">
          <h3 className="font-semibold text-sm mb-2">Important Information</h3>
          <ol className="list-decimal list-inside text-xs text-muted-foreground space-y-1">
            {importantInfo.map((info, index) => <li key={index}>{info}</li>)}
          </ol>
        </div>
        
        <CardFooter className="p-4 bg-muted/20 text-xs text-muted-foreground text-center no-print">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
                <div><strong>Available Seats:</strong> {ticket.seats}</div>
                <div><strong>Cost Price:</strong> ₹{ticket.costPrice.toLocaleString('en-IN')}</div>
                <div><strong>Selling Price:</strong> ₹{ticket.sellingPrice.toLocaleString('en-IN')}</div>
                <div className={profitLoss >= 0 ? 'text-green-600' : 'text-red-600'}>
                    <strong>Profit/Loss:</strong> ₹{Math.abs(profitLoss).toLocaleString('en-IN')}
                </div>
            </div>
        </CardFooter>
      </div>
    </div>
  );
}
