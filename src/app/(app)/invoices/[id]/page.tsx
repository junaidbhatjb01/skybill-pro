'use client';

import { useParams, useRouter } from 'next/navigation';
import { useInvoices } from '@/context/InvoiceContext';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Printer, Download, Mail } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';

export default function InvoiceDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { invoices } = useInvoices();
  const { settings } = useSettings();
  const id = params.id as string;
  const invoice = invoices?.find(inv => inv.id === id);

  if (!invoice) {
    return (
      <div>
        <PageHeader title="Invoice Not Found" description="The requested invoice could not be found." />
        <Button variant="outline" onClick={() => router.push('/invoices')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Invoices
        </Button>
      </div>
    );
  }

  const totalAmount = invoice.items.reduce((acc, item) => acc + item.amount, 0);

  const getInvoiceNumber = (invoiceId: string) => {
    if (!invoices) return '';
    const index = invoices.findIndex(i => i.id === invoiceId);
    return `INV-${String(index + 1).padStart(3, '0')}`;
  }
  
  const paymentMethodDisplay: Record<string, string> = {
    cash: 'Cash',
    upi: 'UPI',
    bank_transfer: 'Bank Transfer',
    other: 'Other'
  }

  return (
    <div>
      <PageHeader title={`Invoice ${getInvoiceNumber(invoice.id)}`} description={`Details for invoice sent to ${invoice.customer}.`}>
        <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
            <Button>
                <Printer className="mr-2 h-4 w-4" />
                Print
            </Button>
             <Button variant="secondary">
                <Download className="mr-2 h-4 w-4" />
                Download
            </Button>
             <Button variant="secondary">
                <Mail className="mr-2 h-4 w-4" />
                Send Email
            </Button>
        </div>
      </PageHeader>
      
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-3xl">Invoice</CardTitle>
              <CardDescription>{getInvoiceNumber(invoice.id)}</CardDescription>
            </div>
            <div className="text-right">
                <p className="font-semibold">{settings.companyName}</p>
                <p className="text-sm text-muted-foreground">{settings.companyAddress}</p>
            </div>
          </div>
          <Separator className="my-4" />
           <div className="grid grid-cols-2 gap-4">
               <div>
                <h3 className="font-semibold mb-2">Bill To:</h3>
                <p>{invoice.customer}</p>
                {/* TODO: Add customer address if available */}
               </div>
               <div className="text-right">
                <p><span className="font-semibold">Invoice Date:</span> {new Date(invoice.invoiceDate.seconds * 1000).toLocaleDateString()}</p>
                <p><span className="font-semibold">Due Date:</span> {new Date(invoice.dueDate.seconds * 1000).toLocaleDateString()}</p>
                 {invoice.paymentMethod && invoice.paymentMethod !== 'other' && (
                  <p><span className="font-semibold">Paid via:</span> {paymentMethodDisplay[invoice.paymentMethod]}</p>
                )}
                <Badge variant={invoice.status === 'paid' ? 'default' : invoice.status === 'overdue' ? 'destructive' : 'secondary'} className="mt-2 text-lg px-4 py-1">
                    {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                </Badge>
               </div>
           </div>
        </CardHeader>
        <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Item Description</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {invoice.items.map((item, index) => (
                        <TableRow key={index}>
                            <TableCell>{item.description}</TableCell>
                            <TableCell className="text-right">₹{item.amount.toLocaleString('en-IN')}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <Separator className="my-4" />
            <div className="flex justify-end">
                <div className="w-full max-w-xs text-right space-y-2">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span>₹{totalAmount.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Tax (0%)</span>
                        <span>₹0.00</span>
                    </div>
                     <Separator />
                    <div className="flex justify-between font-bold text-lg">
                        <span>Total</span>
                        <span>₹{totalAmount.toLocaleString('en-IN')}</span>
                    </div>
                </div>
            </div>
        </CardContent>
        <CardFooter className="text-center text-xs text-muted-foreground">
            Thank you for your business!
        </CardFooter>
      </Card>
    </div>
  );
}
