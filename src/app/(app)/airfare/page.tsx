'use client';

import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PlusCircle, MoreVertical, Eye, Loader2, Edit, Trash } from 'lucide-react';
import Link from 'next/link';
import { useSeries } from '@/context/SeriesContext';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useUsers } from '@/context/UserContext';

export default function AirfarePage() {
  const { tickets, isLoading } = useSeries();
  const { currentUser } = useUsers();

  return (
    <div>
      <PageHeader title="Airfare Management" description="Manage your pre-purchased tickets.">
        <Button asChild>
          <Link href="/airfare/new">
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Ticket
          </Link>
        </Button>
      </PageHeader>
      <Card>
        <CardHeader>
          <CardTitle>Ticket Inventory</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Airline</TableHead>
                <TableHead>Sector</TableHead>
                <TableHead>Timings</TableHead>
                <TableHead>Seats</TableHead>
                <TableHead>Selling Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                 <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : tickets && tickets.length > 0 ? (
                tickets.map((ticket) => (
                  <TableRow key={ticket.id}>
                    <TableCell>
                       <Link href={`/airfare/${encodeURIComponent(ticket.id)}`} className="font-medium text-primary hover:underline">
                        {ticket.airline}
                      </Link>
                      <div className="text-xs text-muted-foreground">{ticket.ticketNumber}</div>
                    </TableCell>
                    <TableCell>{ticket.sector}</TableCell>
                    <TableCell>{ticket.departureTime} - {ticket.arrivalTime}</TableCell>
                    <TableCell>{ticket.seats}</TableCell>
                    <TableCell>₹{ticket.sellingPrice.toLocaleString('en-IN')}</TableCell>
                    <TableCell>
                       <Badge variant={ticket.status === 'available' ? 'default' : ticket.status === 'sold' ? 'secondary' : 'outline'}>
                        {ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                       <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                           <DropdownMenuItem asChild>
                            <Link href={`/airfare/${encodeURIComponent(ticket.id)}`}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </Link>
                          </DropdownMenuItem>
                          {currentUser?.role === 'admin' && (
                            <>
                              <DropdownMenuItem>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem className="text-destructive focus:text-destructive">
                                <Trash className="mr-2 h-4 w-4" />
                                Delete
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center">
                    No tickets added yet.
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
