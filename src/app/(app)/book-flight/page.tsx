'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { useState } from 'react';
import { CalendarIcon, Loader2, PlaneTakeoff, Send, Ticket, CheckCircle } from 'lucide-react';

import { flightBookingSchema, type FlightBookingFormValues } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAirfare, type StoredAirfareTicket } from '@/context/AirfareContext';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type SearchResult = {
  availableTickets: StoredAirfareTicket[];
  passengers: number;
}

export default function BookFlightPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [bookingConfirmation, setBookingConfirmation] = useState<StoredAirfareTicket | null>(null);
  const { toast } = useToast();
  const { tickets, bookSeats } = useAirfare();

  const form = useForm<FlightBookingFormValues>({
    resolver: zodResolver(flightBookingSchema),
    defaultValues: {
      numberOfPassengers: 1,
      cabinClass: 'economy',
      departureDate: new Date(),
    },
  });

  const onSubmit = async (values: FlightBookingFormValues) => {
    setIsLoading(true);
    setSearchResult(null);
    setBookingConfirmation(null);

    // Simulate a network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    try {
      const searchSector = `${values.departureCity.toUpperCase()}-${values.arrivalCity.toUpperCase()}`;
      const availableTickets = tickets.filter(ticket => 
        ticket.sector.toUpperCase() === searchSector && 
        ticket.seats >= values.numberOfPassengers
      );

      if (availableTickets.length > 0) {
        setSearchResult({ availableTickets, passengers: values.numberOfPassengers });
      } else {
         toast({
          variant: 'destructive',
          title: 'No Flights Found',
          description: 'We couldn\'t find any tickets in your inventory for the selected route and passenger count.',
        });
      }
    } catch (error) {
      console.error('Error finding flights:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to find flights. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleBookNow = (ticket: StoredAirfareTicket, passengers: number) => {
    const success = bookSeats(ticket.id, passengers);
    if (success) {
      toast({
        title: 'Booking Successful!',
        description: `${passengers} seat(s) booked on ${ticket.airline} flight ${ticket.ticketNumber}.`,
      });
      setBookingConfirmation(ticket);
      setSearchResult(null); // Clear search results after booking
    } else {
       toast({
        variant: 'destructive',
        title: 'Booking Failed',
        description: 'Could not book the requested number of seats. They may have been sold.',
      });
    }
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-96 gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">Searching your ticket inventory...</p>
        </div>
      );
    }
    if (bookingConfirmation) {
      return (
        <div className="space-y-6 text-center">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
            <h3 className="text-2xl font-semibold">Booking Confirmed!</h3>
            <p className="text-muted-foreground">A ticket has been generated for your flight.</p>
            <Card className="text-left bg-background/50">
              <CardHeader>
                 <CardTitle>{bookingConfirmation.airline} - {bookingConfirmation.sector}</CardTitle>
                 <CardDescription>Ticket Number: {bookingConfirmation.ticketNumber}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Timings</p>
                  <p>{bookingConfirmation.departureTime} - {bookingConfirmation.arrivalTime}</p>
                </div>
                 <div>
                  <p className="text-sm text-muted-foreground">Passengers</p>
                  <p>{form.getValues('numberOfPassengers')}</p>
                </div>
                 <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p>{format(form.getValues('departureDate'), 'PPP')}</p>
                </div>
                 <div className="text-right">
                  <p className="text-sm text-muted-foreground">Total Price</p>
                  <p className="font-bold text-lg text-primary">₹{(bookingConfirmation.sellingPrice * form.getValues('numberOfPassengers')).toLocaleString('en-IN')}</p>
                </div>
              </CardContent>
            </Card>
            <Button onClick={() => setBookingConfirmation(null)}>Book Another Flight</Button>
        </div>
      );
    }
    if (searchResult) {
      return (
         <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Available Flights from Inventory</h3>
              <div className="space-y-4">
                  {searchResult.availableTickets.map((ticket) => (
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
                              <Button onClick={() => handleBookNow(ticket, searchResult.passengers)}>Book Now</Button>
                          </div>
                        </CardContent>
                      </Card>
                  ))}
              </div>
            </div>
          </div>
      );
    }
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4 border-2 border-dashed rounded-lg">
          <Ticket className="h-10 w-10 text-muted-foreground" />
          <p className="text-muted-foreground">Your flight results will be displayed here.</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Book a Flight" description="Find and book flights from your pre-purchased ticket inventory." />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Search Flights</CardTitle>
              <CardDescription>Fill in the details to find available flights.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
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
                      control={form.control}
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
                      control={form.control}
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
                      control={form.control}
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
                      control={form.control}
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

                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? (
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
              <CardTitle>Booking Results</CardTitle>
              <CardDescription>Available flights from your inventory will appear here.</CardDescription>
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
