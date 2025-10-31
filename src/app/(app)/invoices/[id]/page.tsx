
'use client';

import { useParams, useRouter } from 'next/navigation';
import { useInvoices } from '@/context/InvoiceContext';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Printer, Download, Mail } from 'lucide-react';
import { useSettings } from '@/context/SettingsContext';
import { AppLogo } from '@/components/app-logo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import Image from 'next/image';


export default function InvoiceDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { invoices } = useInvoices();
  const { settings } = useSettings();
  const { toast } = useToast();
  const id = params.id as string;
  const invoice = invoices?.find(inv => inv.id === id);

  if (!invoice) {
    return (
      <div className="print-container">
        <PageHeader title="Invoice Not Found" description="The requested invoice could not be found." />
        <Button variant="outline" onClick={() => router.push('/invoices')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Invoices
        </Button>
      </div>
    );
  }

  const getInvoiceNumber = (invoiceId: string) => {
    if (!invoices) return '';
    const sortedInvoices = [...invoices].sort((a, b) => new Date(a.invoiceDate).getTime() - new Date(b.invoiceDate).getTime());
    const index = sortedInvoices.findIndex(i => i.id === invoiceId);
    return `INV-${String(index + 1).padStart(4, '0')}`;
  }

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const invoiceElement = document.getElementById('invoice-to-print');
    if (invoiceElement) {
      html2canvas(invoiceElement, { scale: 2 }).then(canvas => {
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const ratio = canvasWidth / canvasHeight;
        let width = pdfWidth;
        let height = width / ratio;
        if (height > pdfHeight) {
          height = pdfHeight;
          width = height * ratio;
        }

        pdf.addImage(imgData, 'PNG', 0, 0, width, height);
        pdf.save(`invoice-${getInvoiceNumber(invoice.id)}.pdf`);
      });
    }
  };
  
  const handleEmail = () => {
    // This is a placeholder. In a real app, this would trigger a backend service.
    toast({
      title: 'Email Sent (Simulated)',
      description: `Invoice ${getInvoiceNumber(invoice.id)} has been sent to the customer.`,
    });
  }

  const subtotal = invoice.items.reduce((acc, item) => acc + item.amount, 0);
  const igstAmount = subtotal * (invoice.igst || 0) / 100;
  const cgstAmount = subtotal * (invoice.cgst || 0) / 100;
  const sgstAmount = subtotal * (invoice.sgst || 0) / 100;

  const totalAmount = subtotal + igstAmount + cgstAmount + sgstAmount;
  const amountPaid = invoice.amountPaid || 0;
  const amountDue = totalAmount - amountPaid;

  const statusBadgeVariant = () => {
    switch (invoice.status) {
      case 'paid': return 'default';
      case 'overdue': return 'destructive';
      case 'partially-paid': return 'secondary';
      default: return 'outline';
    }
  }

  return (
    <div className="print-container">
      <PageHeader title={`Invoice ${getInvoiceNumber(invoice.id)}`} description={`Details for invoice sent to ${invoice.customer}.`}>
        <div className="flex items-center gap-2 no-print">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
            <Button onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                Print
            </Button>
             <Button variant="secondary" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download
            </Button>
             <Button variant="secondary" onClick={handleEmail}>
                <Mail className="mr-2 h-4 w-4" />
                Send Email
            </Button>
        </div>
      </PageHeader>
      
      <Card id="invoice-to-print" className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 font-sans shadow-lg">
        <CardHeader className="p-0">
          <div className="flex justify-between items-start mb-6">
            <AppLogo />
            <div className="text-right">
              <h1 className="text-3xl font-bold text-primary">INVOICE</h1>
              <p className="text-muted-foreground">{getInvoiceNumber(invoice.id)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-8">
            <div>
              <h3 className="font-semibold text-muted-foreground mb-1">BILLED TO</h3>
              <p className="font-bold">{invoice.customer}</p>
              {/* Assuming customer details would be available via a relation */}
              <p className="text-sm text-muted-foreground">123 Customer Lane, Client City, 110001</p>
              {invoice.gstNumber && <p className="text-sm text-muted-foreground">GSTIN: {invoice.gstNumber}</p>}
            </div>
            <div className="text-right">
              <h3 className="font-semibold text-muted-foreground mb-1">FROM</h3>
              <p className="font-bold">{settings.companyName}</p>
              <p className="text-sm text-muted-foreground">{settings.companyAddress}</p>
            </div>
          </div>
           <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 text-left">
            <div>
                <p className="text-sm text-muted-foreground">Invoice Date</p>
                <p className="font-medium">{new Date(invoice.invoiceDate).toLocaleDateString()}</p>
            </div>
            {invoice.dueDate &&
              <div>
                  <p className="text-sm text-muted-foreground">Due Date</p>
                  <p className="font-medium">{new Date(invoice.dueDate).toLocaleDateString()}</p>
              </div>
            }
            <div className="sm:text-left">
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge variant={statusBadgeVariant()} className="text-base font-semibold">
                    {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                </Badge>
            </div>
           </div>
        </CardHeader>
        <CardContent className="p-0">
            <Table>
                <TableHeader>
                    <TableRow className="bg-muted/50">
                        <TableHead className="w-1/2">ITEM</TableHead>
                        <TableHead className="text-center">QTY</TableHead>
                        <TableHead className="text-right">PRICE (INR)</TableHead>
                        <TableHead className="text-right">TOTAL (INR)</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {invoice.items.map((item, index) => (
                        <TableRow key={index} className="last:border-b-0">
                            <TableCell className="font-medium">{item.description}</TableCell>
                            <TableCell className="text-center">{item.quantity}</TableCell>
                            <TableCell className="text-right">{item.price.toLocaleString('en-IN')}</TableCell>
                            <TableCell className="text-right font-medium">{item.amount.toLocaleString('en-IN')}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <Separator className="my-6" />
            <div className="flex justify-between">
              <div>
                {(settings.bankName || settings.qrCodeImage) && (
                  <div>
                    <h3 className="font-semibold text-muted-foreground mb-2">Payment Details</h3>
                    <div className="flex items-start gap-4">
                      {settings.qrCodeImage && (
                        <div className="p-1 border rounded-md">
                           <Image src={settings.qrCodeImage} alt="QR Code" width={80} height={80} />
                        </div>
                      )}
                      {settings.bankName && (
                        <div className="text-sm">
                           <p><strong>Bank:</strong> {settings.bankName}</p>
                           <p><strong>A/C No:</strong> {settings.accountNumber}</p>
                           <p><strong>IFSC:</strong> {settings.ifscCode}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className="w-full max-w-sm space-y-3">
                  <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span>₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                   {invoice.igst && invoice.igst > 0 && <div className="flex justify-between">
                      <span className="text-muted-foreground">IGST ({invoice.igst}%)</span>
                      <span>₹{igstAmount.toLocaleString('en-IN')}</span>
                  </div>}
                  {invoice.cgst && invoice.cgst > 0 && <div className="flex justify-between">
                      <span className="text-muted-foreground">CGST ({invoice.cgst}%)</span>
                      <span>₹{cgstAmount.toLocaleString('en-IN')}</span>
                  </div>}
                  {invoice.sgst && invoice.sgst > 0 && <div className="flex justify-between">
                      <span className="text-muted-foreground">SGST ({invoice.sgst}%)</span>
                      <span>₹{sgstAmount.toLocaleString('en-IN')}</span>
                  </div>}
                   <Separator />
                  <div className="flex justify-between font-bold text-lg">
                      <span>Total</span>
                      <span>₹{totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                   <div className="flex justify-between">
                      <span className="text-muted-foreground">Amount Paid</span>
                      <span>- ₹{amountPaid.toLocaleString('en-IN')}</span>
                  </div>
                   <Separator />
                  <div className={cn("flex justify-between font-bold text-2xl", amountDue > 0 ? "text-destructive" : "text-primary")}>
                      <span>Amount Due</span>
                      <span>₹{amountDue.toLocaleString('en-IN')}</span>
                  </div>
              </div>
            </div>
        </CardContent>
        <CardFooter className="p-0 mt-8">
           <div className="w-full pt-4 border-t text-center text-xs text-muted-foreground">
            <p className="font-semibold mb-1">Thank you for your business!</p>
            <p>{settings.companyName} | {settings.companyEmail} | {settings.companyPhone}</p>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
