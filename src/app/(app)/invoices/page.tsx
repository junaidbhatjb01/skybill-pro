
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
import { PlusCircle, Download, Printer, Mail, MoreVertical, Eye, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useInvoices } from '@/context/InvoiceContext';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { StoredInvoice } from '@/context/InvoiceContext';

export default function InvoicesPage() {
  const { invoices, isLoading } = useInvoices();

  const calculateTotal = (invoice: StoredInvoice) => {
    const subtotal = invoice.items.reduce((acc, item) => acc + item.amount, 0);
    const igstAmount = subtotal * (invoice.igst || 0) / 100;
    const cgstAmount = subtotal * (invoice.cgst || 0) / 100;
    const sgstAmount = subtotal * (invoice.sgst || 0) / 100;
    return subtotal + igstAmount + cgstAmount + sgstAmount;
  }
  
  const calculateAmountDue = (invoice: StoredInvoice) => {
    const total = calculateTotal(invoice);
    const paid = invoice.amountPaid || 0;
    return total - paid;
  }
  
  const statusBadgeVariant = (status: StoredInvoice['status']) => {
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
                invoices.map((invoice, index) => (
                  <TableRow key={invoice.id}>
                    <TableCell>
                      <Link href={`/invoices/${invoice.id}`} className="font-medium text-primary hover:underline">
                        INV-{String(index + 1).padStart(4, '0')}
                      </Link>
                    </TableCell>
                    <TableCell>{invoice.customer}</TableCell>
                    <TableCell>{new Date(invoice.invoiceDate).toLocaleDateString()}</TableCell>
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
                          <DropdownMenuItem>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Printer className="mr-2 h-4 w-4" />
                            Print
                          </DropdownMenuItem>
                           <DropdownMenuItem>
                            <Mail className="mr-2 h-4 w-4" />
                            Send via Email
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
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
