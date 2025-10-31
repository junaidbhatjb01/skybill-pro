
'use client';

import Link from 'next/link';
import { useBookings } from '@/context/BookingContext';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Eye, Loader2, MoreVertical, Briefcase } from 'lucide-react';
import { useSeries } from '@/context/SeriesContext';

export default function BookingsPage() {
  const { bookings, isLoading } = useBookings();
  const { tickets } = useSeries();

  const getTicketById = (id: string) => tickets.find(t => t.id === id);

  return (
    <div>
      <PageHeader title="All Bookings" description="View and manage all your flight bookings." />
      <Card>
        <CardHeader>
          <CardTitle>Booking History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking ID</TableHead>
                <TableHead>Airline</TableHead>
                <TableHead>Sector</TableHead>
                <TableHead>Lead Passenger</TableHead>
                <TableHead>Booking Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : bookings && bookings.length > 0 ? (
                bookings.map(booking => {
                  const ticket = getTicketById(booking.ticketId);
                  return (
                    <TableRow key={booking.id}>
                      <TableCell>
                        <Link href={`/bookings/${booking.id}`} className="font-medium text-primary hover:underline">
                          {booking.id.slice(0, 8).toUpperCase()}
                        </Link>
                      </TableCell>
                      <TableCell>{ticket?.airline || 'N/A'}</TableCell>
                      <TableCell>{ticket?.sector || 'N/A'}</TableCell>
                      <TableCell>{booking.passengers[0]?.name || 'N/A'}</TableCell>
                      <TableCell>{new Date(booking.bookingDate).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/bookings/${booking.id}`}>
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <div className="flex flex-col items-center gap-2">
                        <Briefcase className="h-8 w-8 text-muted-foreground" />
                        <p>No bookings have been made yet.</p>
                        <Button asChild>
                           <Link href="/book-flight">Book a Flight</Link>
                        </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
