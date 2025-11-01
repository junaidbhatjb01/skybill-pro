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
import { PlusCircle, MoreVertical, Eye, Loader2, Edit, Trash, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useAuth, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
} from "@/components/ui/alert-dialog"
import { useToast } from '@/hooks/use-toast';
import { collection, doc } from 'firebase/firestore';
import { deleteDocumentNonBlocking } from '@/firebase';

export default function AirfarePage() {
  const firestore = useFirestore();
  const { user } = useAuth();
  const { toast } = useToast();

  const ticketsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/air_tickets`);
  }, [firestore, user]);

  const { data: tickets, isLoading } = useCollection(ticketsQuery);
  
  const staffQuery = useMemoFirebase(() => {
    if (!user) return null;
    // Assuming staff role is stored in a document keyed by user's UID
    // This might need adjustment based on your actual data structure.
    // For example, if you have a single document for the user profile:
    return doc(firestore, `agencies/${user.uid}`);
  }, [firestore, user]);
  const { data: agencyUser } = useDoc(staffQuery);
  const currentUserIsAdmin = agencyUser?.role === 'admin';


  const handleDelete = (id: string) => {
    if (!user) return;
    const ticketDoc = doc(firestore, `agencies/${user.uid}/air_tickets`, id);
    deleteDocumentNonBlocking(ticketDoc);
    toast({
      title: 'Ticket Deleted',
      description: 'The ticket has been removed from your inventory.',
    });
  }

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
                          {currentUserIsAdmin && (
                          <>
                            <DropdownMenuItem asChild>
                              <Link href={`/airfare/edit/${encodeURIComponent(ticket.id)}`}>
                                <Edit className="mr-2 h-4 w-4" />
                                Edit
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <div className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-destructive focus:text-destructive">
                                <Trash className="mr-2 h-4 w-4" />
                                <span>Delete</span>
                                </div>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete this ticket.
                                </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(ticket.id)}>
                                    Continue
                                </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                            </AlertDialog>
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
