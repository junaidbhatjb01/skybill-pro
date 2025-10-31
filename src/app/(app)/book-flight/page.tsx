'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { useState } from 'react';
import { CalendarIcon, Loader2, PlaneTakeoff, Send, Ticket, CheckCircle, ArrowLeft, Printer, Download, Share2 } from 'lucide-react';

import { flightBookingSchema, passengersFormSchema, type FlightBookingFormValues, type PassengersFormValues } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAirfare, type StoredAirfareTicket } from '@/context/AirfareContext';
import { useSettings } from '@/context/SettingsContext';
import { AppLogo } from '@/components/app-logo';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

type SearchResult = {
  availableTickets: StoredAirfareTicket[];
  passengers: number;
}

type BookingState = 
  | { step: 'idle' }
  | { step: 'loading' }
  | { step: 'results', result: SearchResult }
  | { step: 'passenger-details', ticket: StoredAirfareTicket, passengers: number }
  | { step: 'confirmation', ticket: StoredAirfareTicket, passengers: PassengersFormValues };


export default function BookFlightPage() {
  const [bookingState, setBookingState] = useState<BookingState>({ step: 'idle' });
  const { toast } = useToast();
  const { settings } = useSettings();
  const { tickets, bookSeats } = useAirfare();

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
  
  const handleSelectFlight = (ticket: StoredAirfareTicket, passengers: number) => {
    replace(Array(passengers).fill({ name: '', email: '', contact: '' }));
    setBookingState({ step: 'passenger-details', ticket, passengers });
  }

  const onPassengerSubmit = (passengersData: PassengersFormValues) => {
    if (bookingState.step !== 'passenger-details') return;

    const { ticket, passengers } = bookingState;
    const success = bookSeats(ticket.id, passengers);

    if (success) {
      toast({
        title: 'Booking Successful!',
        description: `${passengers} seat(s) booked on ${ticket.airline} flight ${ticket.ticketNumber}.`,
      });
      setBookingState({ step: 'confirmation', ticket, passengers: passengersData });
    } else {
       toast({
        variant: 'destructive',
        title: 'Booking Failed',
        description: 'Could not book the requested number of seats. They may have been sold.',
      });
       setBookingState({ step: 'results', result: { availableTickets: [ticket], passengers: passengers } });
    }
  }

  const resetBooking = () => {
    setBookingState({ step: 'idle' });
    passengersForm.reset();
    searchForm.reset({
        numberOfPassengers: 1,
        cabinClass: 'economy',
        departureDate: new Date(),
        departureCity: '',
        arrivalCity: '',
        returnDate: null,
    });
  }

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
              <Button variant="ghost" onClick={() => setBookingState({ step: 'results', result: { availableTickets: [bookingState.ticket], passengers: bookingState.passengers } })} className="mb-4">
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
                              <Button type="submit" className="w-full">
                                {passengersForm.formState.isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Confirm Booking'}
                              </Button>
                          </form>
                      </Form>
                  </CardContent>
              </Card>
          </div>
        );

      case 'confirmation':
        const { ticket, passengers } = bookingState;
        return (
          <div className="space-y-6">
              <div className="text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
                <h3 className="text-2xl font-semibold">Booking Confirmed!</h3>
                <p className="text-muted-foreground">Your e-ticket has been generated.</p>
              </div>

              <Card className="text-left bg-background/50 border-2 border-primary/50 shadow-lg" id="ticket-to-print">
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
                           <p className="text-lg">{searchForm.getValues('departureCity').toUpperCase()}</p>
                        </div>
                         <div className="flex justify-center items-center">
                           <Separator className="w-1/4" /><PlaneTakeoff className="h-6 w-6 text-muted-foreground mx-2" /><Separator className="w-1/4" />
                        </div>
                        <div className="text-center">
                           <p className="text-2xl font-bold">{ticket.arrivalTime}</p>
                           <p className="text-lg">{searchForm.getValues('arrivalCity').toUpperCase()}</p>
                        </div>
                    </div>
                    
                    <Separator />

                    <div>
                        <h4 className="font-semibold mb-2">Passengers</h4>
                        <div className="space-y-2">
                        {passengers.passengers.map((p, i) => (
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
                        <p className="font-semibold">{format(searchForm.getValues('departureDate'), 'PPP')}</p>
                      </div>
                       <div>
                        <p className="text-sm text-muted-foreground">Passengers</p>
                        <p className="font-semibold">{passengers.passengers.length}</p>
                      </div>
                       <div className="text-right">
                        <p className="text-sm text-muted-foreground">Total Price</p>
                        <p className="font-bold text-lg text-primary">₹{(ticket.sellingPrice * passengers.passengers.length).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                </CardContent>
              </Card>

              <div className="text-center space-x-2">
                <Button onClick={() => window.print()}>
                  <Printer className="mr-2 h-4 w-4"/> Print
                </Button>
                <Button variant="outline">
                  <Download className="mr-2 h-4 w-4"/> Download
                </Button>
                 <Button variant="outline">
                  <Share2 className="mr-2 h-4 w-4"/> Share
                </Button>
              </div>
              <div className="text-center mt-4">
                <Button onClick={resetBooking}>Book Another Flight</Button>
              </div>
          </div>
        );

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
        <div className="lg:col-span-1">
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
                                  className={cn('pl-3 text-left font-normal', !field.value && 'text-muted-foreground')}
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
                          <FormLabel>Cabin Class</FormLabel>
                           <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-2">
          <Card className="min-h-full">
            <CardHeader>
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
