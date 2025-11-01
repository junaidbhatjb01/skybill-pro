'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { useState, useMemo } from 'react';
import { CalendarIcon, Loader2, PlaneTakeoff, Send, Ticket, CheckCircle, ArrowLeft, Printer, Download, Share2 } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore';

import { flightBookingSchema, passengersFormSchema, type FlightBookingFormValues, type PassengersFormValues } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { AppLogo } from '@/components/app-logo';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { useAuth, useCollection, useFirestore, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import type { StoredSeriesTicket, StoredBooking } from '@/lib/schemas';

type SearchResult = {
  availableTickets: StoredSeriesTicket[];
  passengers: number;
}

type BookingState = 
  | { step: 'idle' }
  | { step: 'loading' }
  | { step: 'results', result: SearchResult }
  | { step: 'passenger-details', ticket: StoredSeriesTicket, passengers: number }
  | { step: 'confirmation', bookingId: string };


export default function BookFlightPage() {
  const [bookingState, setBookingState] = useState<BookingState>({ step: 'idle' });
  const { toast } = useToast();
  const { user } = useAuth();
  const firestore = useFirestore();
  const agencyId = user?.uid;

  const ticketsQuery = useMemoFirebase(() => {
    if (!agencyId) return null;
    return collection(firestore, `agencies/${agencyId}/air_tickets`);
  }, [firestore, agencyId]);
  const { data: tickets } = useCollection(ticketsQuery);

  const bookingsQuery = useMemoFirebase(() => {
    if (!agencyId) return null;
    return collection(firestore, `agencies/${agencyId}/bookings`);
  }, [firestore, agencyId]);
  const { data: bookings } = useCollection(bookingsQuery);
  
  const getBookingById = (id: string) => {
    const booking = bookings?.find(b => b.id === id);
    if (!booking) return null;
    const ticket = tickets?.find(t => t.id === booking.ticketId);
    if (!ticket) return null;
    return { ...booking, ticket };
  }

  const searchForm = useForm<FlightBookingFormValues>({
    resolver: zodResolver(flightBookingSchema),
    defaultValues: {
      numberOfPassengers: 1,
      cabinClass: 'economy',
      departureDate: new Date(),
    },
  });
  
  const passengersForm = useForm<PassengersFormValues>({
    resolver: zodResolver(passengersFormSchema),
  });

  const { fields, replace } = useFieldArray({
    control: passengersForm.control,
    name: 'passengers',
  });

  const onSearchSubmit = async (values: FlightBookingFormValues) => {
    setBookingState({ step: 'loading' });

    await new Promise(resolve => setTimeout(resolve, 1000));

    if (!tickets) {
        toast({ variant: 'destructive', title: 'Could not fetch ticket inventory.' });
        setBookingState({ step: 'idle' });
        return;
    }

    try {
      const searchSector = `${values.departureCity.toUpperCase()}-${values.arrivalCity.toUpperCase()}`;
      const availableTickets = tickets.filter(ticket => 
        ticket.sector.toUpperCase() === searchSector && 
        ticket.seats >= values.numberOfPassengers
      );

      if (availableTickets.length > 0) {
        setBookingState({ step: 'results', result: { availableTickets, passengers: values.numberOfPassengers } });
      } else {
         toast({
          variant: 'destructive',
          title: 'No Flights Found',
          description: 'We couldn\'t find any tickets in your inventory for the selected route and passenger count.',
        });
        setBookingState({ step: 'idle' });
      }
    } catch (error) {
      console.error('Error finding flights:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to find flights. Please try again.',
      });
      setBookingState({ step: 'idle' });
    }
  };
  
  const handleSelectFlight = (ticket: StoredSeriesTicket, passengers: number) => {
    replace(Array(passengers).fill({ name: '', email: '', contact: '' }));
    setBookingState({ step: 'passenger-details', ticket, passengers });
  }

  const onPassengerSubmit = async (passengersData: PassengersFormValues) => {
    if (bookingState.step !== 'passenger-details' || !agencyId) return;

    const { ticket } = bookingState;
    const passengerCount = passengersData.passengers.length;
    
    try {
        const ticketRef = doc(firestore, `agencies/${agencyId}/air_tickets`, ticket.id);
        const newSeatCount = ticket.seats - passengerCount;

        await updateDoc(ticketRef, { 
            seats: newSeatCount,
            status: newSeatCount > 0 ? 'available' : 'sold'
        });

        // Create new booking
        const bookingsCollection = collection(firestore, `agencies/${agencyId}/bookings`);
        const newBookingData = {
          ticketId: ticket.id,
          passengers: passengersData.passengers,
          bookingDate: serverTimestamp(),
          searchData: {
              departureCity: searchForm.getValues('departureCity'),
              arrivalCity: searchForm.getValues('arrivalCity'),
              departureDate: searchForm.getValues('departureDate'),
          },
        };

        const newBookingRef = await addDocumentNonBlocking(bookingsCollection, newBookingData);
        
        toast({
          title: 'Booking Successful!',
          description: `${passengerCount} seat(s) booked on ${ticket.airline} flight ${ticket.ticketNumber}.`,
        });

        // Auto-generate invoice
        const totalAmount = ticket.sellingPrice * passengerCount;
        const invoicesCollection = collection(firestore, `agencies/${agencyId}/invoices`);
        await addDocumentNonBlocking(invoicesCollection, {
          customer: passengersData.passengers[0].name,
          invoiceDate: serverTimestamp(),
          dueDate: serverTimestamp(), // Or some logic for due date
          items: [{
            description: `Flight Ticket: ${ticket.airline} ${ticket.ticketNumber} - ${ticket.sector} for ${passengerCount} passenger(s)`,
            quantity: 1,
            price: totalAmount,
            amount: totalAmount,
          }],
          status: 'paid', // Assuming payment is collected at booking
        });
        toast({
          title: 'Invoice Generated',
          description: `Invoice for ${passengersData.passengers[0].name} has been created.`,
        });

        setBookingState({ step: 'confirmation', bookingId: newBookingRef.id });

    } catch (error: any) {
        toast({
            variant: "destructive",
            title: "Booking Failed",
            description: error.message || "An unexpected error occurred."
        });
        setBookingState({ step: 'idle' });
    }
  }

  const handlePrint = () => {
    window.print();
  }

  const handleDownload = () => {
    if (bookingState.step !== 'confirmation') return;
    
    const bookingData = getBookingById(bookingState.bookingId);
    if (!bookingData) return;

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
        pdf.save(`ticket-${bookingData.ticket.ticketNumber}.pdf`);
      });
    }
  };

  const handleShare = async () => {
    if (bookingState.step !== 'confirmation') return;
    const booking = getBookingById(bookingState.bookingId);
    if (!booking) return;

    const { ticket, passengers, searchData } = booking;
    
    const shareData = {
      title: `Your Flight Ticket: ${ticket.airline} ${ticket.ticketNumber}`,
      text: `E-Ticket for ${passengers.length} passenger(s) on flight ${ticket.airline} ${ticket.ticketNumber} from ${searchData.departureCity} to ${searchData.arrivalCity}.`,
      url: window.location.href, // Or a link to a public view of the ticket if available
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


  const resetBooking = () => {
    setBookingState({ step: 'idle' });
    passengersForm.reset();
    searchForm.reset({
        numberOfPassengers: 1,
        cabinClass: 'economy',
        departureDate: new Date(),
        departureCity: '',
        arrivalCity: '',
        returnDate: undefined,
    });
  }
  
  const importantInfo = [
    "You must web check-in on the airline website and obtain a boarding pass.",
    "Reach the terminal at least 2 hours prior to the departure for domestic flight and 4 hours prior to the departure of international flight.",
    "For departure terminal please check with the airline first.",
    "Date & Time is calculated based on the local time of the city/destination.",
    "Use the Airline PNR for all Correspondence directly with the Airline.",
    "For rescheduling/cancellation within 4 hours of the departure time contact the airline directly.",
    "Your ability to travel is at the sole discretion of the airport authorities and we shall not be held responsible.",
  ];


  const renderContent = () => {
    switch (bookingState.step) {
      case 'loading':
        return (
          <div className="flex flex-col items-center justify-center h-96 gap-4">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-muted-foreground">Searching your ticket inventory...</p>
          </div>
        );
      
      case 'results':
        return (
           <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Available Flights from Inventory</h3>
                <div className="space-y-4">
                    {bookingState.result.availableTickets.map((ticket) => (
                        <Card key={ticket.id} className="bg-background/50">
                          <CardContent className="p-4 grid grid-cols-4 items-center gap-4">
                            <div className="col-span-2 space-y-1">
                                <p className="font-semibold">{ticket.airline} <span className="text-muted-foreground font-normal">{ticket.ticketNumber}</span></p>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span>{ticket.departureTime}</span>
                                    <PlaneTakeoff className="h-4 w-4" />
                                    <span>{ticket.arrivalTime}</span>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="font-bold text-lg text-primary">₹{ticket.sellingPrice.toLocaleString('en-IN')}</p>
                                <p className="text-xs text-muted-foreground">per passenger</p>
                            </div>
                            <div className="text-right">
                                <Button onClick={() => handleSelectFlight(ticket, bookingState.result.passengers)}>Book Now</Button>
                            </div>
                          </CardContent>
                        </Card>
                    ))}
                </div>
              </div>
            </div>
        );

      case 'passenger-details':
        return (
          <div>
              <Button variant="ghost" onClick={() => setBookingState({ step: 'results', result: { availableTickets: [bookingState.ticket], passengers: bookingState.passengers } })} className="mb-4 no-print">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to results
              </Button>
              <Card>
                  <CardHeader>
                      <CardTitle>Passenger Details</CardTitle>
                      <CardDescription>Enter information for all {bookingState.passengers} passengers.</CardDescription>
                  </CardHeader>
                  <CardContent>
                      <Form {...passengersForm}>
                          <form onSubmit={passengersForm.handleSubmit(onPassengerSubmit)} className="space-y-6">
                              {fields.map((field, index) => (
                                <div key={field.id} className="p-4 border rounded-md">
                                  <p className="font-semibold mb-4">Passenger {index + 1}</p>
                                  <div className="space-y-4">
                                    <FormField
                                        control={passengersForm.control}
                                        name={`passengers.${index}.name`}
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Full Name</FormLabel>
                                            <FormControl><Input placeholder="John Doe" {...field} /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <FormField
                                        control={passengersForm.control}
                                        name={`passengers.${index}.email`}
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>Email Address</FormLabel>
                                            <FormControl><Input type="email" placeholder="john.doe@example.com" {...field} /></FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                        />
                                        <FormField
                                        control={passengersForm.control}
                                        name={`passengers.${index}.contact`}
                                        render={({ field }) => (
                                            <FormItem>
                                            <FormLabel>Mobile Number</FormLabel>
                                            <FormControl><Input placeholder="+91 98765 43210" {...field} /></FormControl>
                                            <FormMessage />
                                            </FormItem>
                                        )}
                                        />
                                    </div>
                                  </div>
                                </div>
                              ))}
                              <Button type="submit" className="w-full" disabled={passengersForm.formState.isSubmitting}>
                                {passengersForm.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Confirm Booking'}
                              </Button>
                          </form>
                      </Form>
                  </CardContent>
              </Card>
          </div>
        );

      case 'confirmation': {
        const booking = getBookingById(bookingState.bookingId);
        if (!booking) {
          return (
            <div className="flex flex-col items-center justify-center h-96 gap-4">
                <p className="text-muted-foreground">Could not find booking details.</p>
                <Button onClick={resetBooking}>Start Over</Button>
            </div>
          );
        }

        const { ticket, passengers, searchData } = booking;
        
        return (
          <div className="space-y-6">
              <div className="text-center no-print">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                <h3 className="text-2xl font-semibold">Booking Confirmed!</h3>
                <p className="text-muted-foreground">Your e-ticket has been generated.</p>
              </div>

              <Card className="text-left bg-background/50 shadow-lg border" id="ticket-to-print">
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
                        {passengers.map((p, i) => (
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

              <div className="text-center space-x-2 no-print">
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
              <div className="text-center mt-4 no-print">
                <Button onClick={resetBooking}>Book Another Flight</Button>
              </div>
          </div>
        );
      }
      case 'idle':
      default:
        return (
          <div className="flex flex-col items-center justify-center h-96 gap-4 border-2 border-dashed rounded-lg">
              <Ticket className="h-10 w-10 text-muted-foreground" />
              <p className="text-muted-foreground">Your flight results will be displayed here.</p>
          </div>
        );
    }
  }

  return (
    <div>
      <PageHeader title="Book a Flight" description="Find and book flights from your pre-purchased ticket inventory." />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1 no-print">
           <Card className={cn(bookingState.step !== 'idle' && bookingState.step !== 'loading' && 'hidden lg:block')}>
            <CardHeader>
              <CardTitle>Search Flights</CardTitle>
              <CardDescription>Fill in the details to find available flights.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...searchForm}>
                <form onSubmit={searchForm.handleSubmit(onSearchSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={searchForm.control}
                      name="departureCity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>From</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., DEL" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={searchForm.control}
                      name="arrivalCity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>To</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., BOM" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={searchForm.control}
                      name="departureDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Departure</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={'outline'}
                                  className={cn('w-full justify-start pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}
                                >
                                  {field.value ? format(field.value, 'PPP') : <span>Pick a date</span>}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={searchForm.control}
                      name="numberOfPassengers"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Passengers</FormLabel>
                          <FormControl>
                            <Input type="number" min="1" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 1)} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                      control={searchForm.control}
                      name="cabinClass"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cabin Class</FormLabel>                           <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select class" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="economy">Economy</SelectItem>
                              <SelectItem value="business">Business</SelectItem>
                              <SelectItem value="first">First</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                  <Button type="submit" className="w-full" disabled={bookingState.step === 'loading'}>
                    {bookingState.step === 'loading' ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="mr-2 h-4 w-4" />
                    )}
                    Find Flights
                  </Button>
                </form>              </Form>
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-2">
          <Card className="min-h-full print-container">
            <CardHeader className="no-print">
              <CardTitle>Booking Status</CardTitle>
              <CardDescription>Your booking details will appear here.</CardDescription>
            </CardHeader>
            <CardContent>
              {renderContent()}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
