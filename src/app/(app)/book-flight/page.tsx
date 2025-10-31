'use client';

import type { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';
import { useState } from 'react';
import { CalendarIcon, Loader2, Plane, PlaneTakeoff, Send } from 'lucide-react';

import { airfareBookingTool, type AirfareBookingToolOutput } from '@/ai/flows/airfare-booking-tool';
import { flightBookingSchema, type FlightBookingFormValues } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function BookFlightPage() {
  const [result, setResult] = useState<AirfareBookingToolOutput | null>(null);
  const { toast } = useToast();

  const form = useForm<FlightBookingFormValues>({
    resolver: zodResolver(flightBookingSchema),
    defaultValues: {
      numberOfPassengers: 1,
      cabinClass: 'economy',
      departureDate: new Date(),
      returnDate: null,
    },
  });

  const onSubmit = async (values: FlightBookingFormValues) => {
    setResult(null);
    try {
      const input = {
        ...values,
        departureDate: format(values.departureDate, 'yyyy-MM-dd'),
        returnDate: values.returnDate ? format(values.returnDate, 'yyyy-MM-dd') : null,
      };
      const response = await airfareBookingTool(input);
      setResult(response);
    } catch (error) {
      console.error('Error booking flight:', error);
      toast({
        variant: 'destructive',
        title: 'An error occurred',
        description: 'Failed to find flights. Please try again.',
      });
    }
  };

  return (
    <div>
      <PageHeader title="Airfare Booking Tool" description="Use our AI assistant to find and book flights." />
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
                            <Input placeholder="e.g., New Delhi" {...field} />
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
                            <Input placeholder="e.g., Mumbai" {...field} />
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
                                  className={cn(
                                    'pl-3 text-left font-normal',
                                    !field.value && 'text-muted-foreground'
                                  )}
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
                      name="returnDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Return (Optional)</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={'outline'}
                                  className={cn(
                                    'pl-3 text-left font-normal',
                                    !field.value && 'text-muted-foreground'
                                  )}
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
                                disabled={(date) => date < (form.getValues('departureDate') || new Date())}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="numberOfPassengers"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Passengers</FormLabel>
                          <FormControl>
                            <Input type="number" min="1" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                  </div>

                  <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? (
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
              <CardDescription>Available flights and booking confirmation will appear here.</CardDescription>
            </CardHeader>
            <CardContent>
              {form.formState.isSubmitting ? (
                <div className="flex flex-col items-center justify-center h-96 gap-4">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <p className="text-muted-foreground">Our AI is searching for the best flights...</p>
                </div>
              ) : result ? (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Available Flights</h3>
                    <div className="space-y-4">
                        {result.flightDetails.map((flight, index) => (
                           <Card key={index} className="bg-background/50">
                             <CardContent className="p-4 grid grid-cols-3 items-center gap-4">
                               <div className="col-span-2 space-y-1">
                                    <p className="font-semibold">{flight.airline} <span className="text-muted-foreground font-normal">{flight.flightNumber}</span></p>
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <span>{flight.departureTime}</span>
                                        <PlaneTakeoff className="h-4 w-4" />
                                        <span>{flight.arrivalTime}</span>
                                    </div>
                               </div>
                               <div className="text-right">
                                    <p className="font-bold text-lg text-primary">₹{flight.price.toLocaleString('en-IN')}</p>
                                    <p className="text-xs text-muted-foreground">per passenger</p>
                               </div>
                             </CardContent>
                           </Card>
                        ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Booking Confirmation</h3>
                    <div className="p-4 bg-accent/20 border border-accent rounded-lg">
                        <p className="text-accent-foreground">{result.ticketIssueConfirmation}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-96 gap-4 border-2 border-dashed rounded-lg">
                    <Plane className="h-10 w-10 text-muted-foreground" />
                    <p className="text-muted-foreground">Your flight results will be displayed here.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
