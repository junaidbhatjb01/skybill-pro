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
import { PlusCircle, MoreVertical, Eye, Loader2, Edit, Trash2 } from 'lucide-react';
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
} from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { collection, doc } from 'firebase/firestore';
import { deleteDocumentNonBlocking } from '@/firebase';
import type { InvoiceFormValues } from '@/lib/schemas';

export default function InvoicesPage() {
  const firestore = useFirestore();
  const { user } = useAuth();
  const { toast } = useToast();

  const invoicesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/invoices`);
  }, [firestore, user]);
  const { data: invoices, isLoading } = useCollection(invoicesQuery);

  const staffQuery = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, `agencies/${user.uid}`);
  }, [firestore, user]);
  const { data: agencyUser } = useDoc(staffQuery);
  const currentUserIsAdmin = agencyUser?.role === 'admin';

  const getInvoiceNumber = (invoiceId: string, index: number) => {
    return `INV-${String(index + 1).padStart(4, '0')}`
  }

  const handleDelete = (id: string, invNumber: string) => {
    if (!user) return;
    const invoiceDoc = doc(firestore, `agencies/${user.uid}/invoices`, id);
    deleteDocumentNonBlocking(invoiceDoc);
    toast({
        title: "Invoice Deleted",
        description: `Invoice ${invNumber} has been deleted.`
    });
  }

  const calculateTotal = (invoice: InvoiceFormValues) => {
    const subtotal = invoice.items.reduce((acc, item) => acc + item.amount, 0);
    const igstAmount = subtotal * (invoice.igst || 0) / 100;
    const cgstAmount = subtotal * (invoice.cgst || 0) / 100;
    const sgstAmount = subtotal * (invoice.sgst || 0) / 100;
    return subtotal + igstAmount + cgstAmount + sgstAmount;
  }
  
  const calculateAmountDue = (invoice: InvoiceFormValues) => {
    const total = calculateTotal(invoice);
    const paid = invoice.amountPaid || 0;
    return total - paid;
  }
  
  const statusBadgeVariant = (status: InvoiceFormValues['status']) => {
    switch (status) {
      case 'paid': return 'default';
      case 'overdue': return 'destructive';
      case 'partially-paid': return 'secondary';
      default: return 'outline';
    }
  }


  return (
    <div>
      <PageHeader title="Invoices" description="Manage your customer invoices.">
        <Button asChild>
          <Link href="/invoices/new">
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Invoice
          </Link>
        </Button>
      </PageHeader>
      <Card>
        <CardHeader>
          <CardTitle>Invoice List</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Total Amount</TableHead>
                <TableHead className="text-right">Amount Due</TableHead>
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
              ) : invoices && invoices.length > 0 ? (
                invoices.map((invoice, index) => {
                  const invNumber = getInvoiceNumber(invoice.id, index);
                  return (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <Link href={`/invoices/${invoice.id}`} className="font-medium text-primary hover:underline">
                        {invNumber}
                      </Link>
                    </TableCell>
                    <TableCell>{invoice.customer}</TableCell>
                    <TableCell>{invoice.invoiceDate.toDate().toLocaleDateString()}</TableCell>
                    <TableCell className="text-right">
                      ₹{calculateTotal(invoice).toLocaleString('en-IN')}
                    </TableCell>
                     <TableCell className={cn("text-right font-medium", calculateAmountDue(invoice) > 0 ? 'text-destructive' : 'text-green-600')}>
                      ₹{calculateAmountDue(invoice).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell>
                       <Badge variant={statusBadgeVariant(invoice.status)}>
                        {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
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
                            <Link href={`/invoices/${invoice.id}`}>
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </Link>
                          </DropdownMenuItem>
                          {currentUserIsAdmin && (
                            <>
                                <DropdownMenuItem>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <div className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-destructive focus:text-destructive">
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            <span>Delete</span>
                                        </div>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                        This will permanently delete invoice {invNumber}.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDelete(invoice.id, invNumber)}>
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
                )})
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24">
                    No invoices created yet.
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
