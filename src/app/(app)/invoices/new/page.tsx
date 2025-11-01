
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { CalendarIcon, Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { useEffect } from 'react';
import { collection, serverTimestamp } from 'firebase/firestore';

import { invoiceSchema, type InvoiceFormValues } from '@/lib/schemas';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useAuth, useCollection, useFirestore, addDocumentNonBlocking, useMemoFirebase } from '@/firebase';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Separator } from '@/components/ui/separator';

export default function CreateInvoicePage() {
  const router = useRouter();
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useAuth();
  
  const goodsQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/goods`);
  }, [firestore, user]);
  const { data: inventory } = useCollection(goodsQuery);
  
  const form = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: {
      status: 'draft',
      invoiceDate: new Date(),
      items: [{ description: '', quantity: 1, price: 0, amount: 0 }],
      paymentMethod: 'other',
      igst: 0,
      cgst: 0,
      sgst: 0,
      amountPaid: 0,
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  const watchedItems = useWatch({
    control: form.control,
    name: 'items',
  });
  
  const watchedTaxes = useWatch({
    control: form.control,
    name: ['igst', 'cgst', 'sgst'],
  });

  useEffect(() => {
    watchedItems.forEach((item, index) => {
      const quantity = item.quantity || 0;
      const price = item.price || 0;
      const newAmount = quantity * price;
      if (item.amount !== newAmount) {
        form.setValue(`items.${index}.amount`, newAmount, { shouldValidate: true });
      }
    });
  }, [watchedItems, form]);


  const onSubmit = (values: InvoiceFormValues) => {
    if (!user) {
        toast({ variant: 'destructive', title: 'Authentication Error', description: 'You must be logged in to create an invoice.' });
        return;
    }
    const invoicesCollection = collection(firestore, `agencies/${user.uid}/invoices`);
    addDocumentNonBlocking(invoicesCollection, {
        ...values,
        agencyId: user.uid,
        createdAt: serverTimestamp(),
    });
    toast({
      title: 'Invoice Created',
      description: `Successfully created invoice for ${values.customer}.`,
    });
    router.push('/invoices');
  };

  const handleInventoryItemSelect = (inventoryItemId: string, index: number) => {
    const selectedItem = inventory?.find(i => i.id === inventoryItemId);
    if (selectedItem) {
      update(index, {
        inventoryItemId: selectedItem.id,
        description: selectedItem.name,
        quantity: 1,
        price: selectedItem.sellingPrice,
        amount: selectedItem.sellingPrice,
      });
    }
  };


  const subtotal = watchedItems.reduce((acc, item) => acc + (item.amount || 0), 0);
  const [igst, cgst, sgst] = watchedTaxes.map(val => parseFloat(val as any) || 0);
  const igstAmount = subtotal * (igst / 100);
  const cgstAmount = subtotal * (cgst / 100);
  const sgstAmount = subtotal * (sgst / 100);
  
  const totalAmount = subtotal + igstAmount + cgstAmount + sgstAmount;
  const amountPaid = form.watch('amountPaid') || 0;
  const amountDue = totalAmount - amountPaid;

  // Auto-update status based on payment
  useEffect(() => {
    if (amountPaid === 0) {
      if (form.getValues('status') === 'paid' || form.getValues('status') === 'partially-paid') {
         form.setValue('status', 'sent'); // or draft
      }
    } else if (amountDue <= 0) {
      form.setValue('status', 'paid');
    } else if (amountPaid > 0 && amountDue > 0) {
      form.setValue('status', 'partially-paid');
    }
  }, [amountPaid, amountDue, form]);


  return (
    <div>
      <PageHeader title="Create New Invoice" description="Fill out the form to generate a new invoice." />
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Invoice Details</CardTitle>
              <CardDescription>Select customer, dates, and status.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <FormField
                  control={form.control}
                  name="customer"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer</FormLabel>
                      {/* TODO: This should be a search/select component for existing customers */}
                      <FormControl>
                         <Input placeholder="Enter customer name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="sent">Sent</SelectItem>
                          <SelectItem value="paid">Paid</SelectItem>
                          <SelectItem value="partially-paid">Partially Paid</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="invoiceDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Invoice Date</FormLabel>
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
                          <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Due Date (Optional)</FormLabel>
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
                            disabled={(date) => date < form.getValues('invoiceDate')}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <FormField
                    control={form.control}
                    name="paymentMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Payment Method</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select payment method" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="cash">Cash</SelectItem>
                            <SelectItem value="upi">UPI</SelectItem>
                            <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="gstNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer GST (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 29AABCU9603R1ZJ" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
              </div>
            </CardContent>
          </Card>
          
          <Card>
             <CardHeader>
              <CardTitle>Invoice Items</CardTitle>
              <CardDescription>Add the items or services for this invoice.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {fields.map((item, index) => {
                const selectedInventoryItem = inventory?.find(i => i.id === item.inventoryItemId);
                return (
                <div key={item.id} className="flex items-start gap-4">
                  <div className="grid gap-2 flex-1">
                    <FormLabel className={cn(index !== 0 && "sr-only")}>Item</FormLabel>
                    <div className="flex gap-2">
                       <FormField
                          control={form.control}
                          name={`items.${index}.inventoryItemId`}
                          render={({ field }) => (
                            <FormItem className="w-1/3">
                              <Select onValueChange={(value) => handleInventoryItemSelect(value, index)} value={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select an item" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {inventory?.map(invItem => (
                                    <SelectItem key={invItem.id} value={invItem.id} disabled={invItem.quantity === 0}>
                                      {invItem.name} (Qty: {invItem.quantity})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                         <FormField
                          control={form.control}
                          name={`items.${index}.description`}
                          render={({ field }) => (
                            <FormItem className="flex-1">
                              <FormControl>
                                <Input {...field} placeholder="Or enter custom item" disabled={!!item.inventoryItemId} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                    </div>
                  </div>
                  <FormField
                    control={form.control}
                    name={`items.${index}.quantity`}
                    render={({ field }) => (
                      <FormItem>
                         <FormLabel className={cn(index !== 0 && "sr-only")}>Qty</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} placeholder="1" className="w-20" onChange={e => field.onChange(parseInt(e.target.value) || 1)} min="1" max={selectedInventoryItem?.quantity} />
                        </FormControl>
                         <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`items.${index}.price`}
                    render={({ field }) => (
                      <FormItem>
                          <FormLabel className={cn(index !== 0 && "sr-only")}>Price (INR)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} placeholder="0.00" className="w-28" onChange={e => field.onChange(parseFloat(e.target.value) || 0)} disabled={!!item.inventoryItemId}/>
                        </FormControl>
                          <FormMessage />
                      </FormItem>
                    )}
                  />
                   <FormField
                    control={form.control}
                    name={`items.${index}.amount`}
                    render={({ field }) => (
                      <FormItem>
                          <FormLabel className={cn(index !== 0 && "sr-only")}>Amount (INR)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} placeholder="0.00" className="w-32" readOnly />
                        </FormControl>
                          <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="pt-8">
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={fields.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )})}
               <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => append({ description: '', quantity: 1, price: 0, amount: 0 })}
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Item
              </Button>

              <Separator className="my-6" />

                <div className="flex justify-end">
                    <div className="w-full max-w-lg space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <h4 className="text-sm font-medium mb-2">Taxes</h4>
                                <div className="grid grid-cols-3 gap-2">
                                     <FormField
                                        control={form.control}
                                        name="igst"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>IGST (%)</FormLabel>
                                            <FormControl>
                                            <Input type="number" placeholder="0" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="cgst"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>CGST (%)</FormLabel>
                                            <FormControl>
                                            <Input type="number" placeholder="0" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="sgst"
                                        render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>SGST (%)</FormLabel>
                                            <FormControl>
                                            <Input type="number" placeholder="0" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                             <div>
                                <h4 className="text-sm font-medium mb-2">Payments</h4>
                                 <FormField
                                    control={form.control}
                                    name="amountPaid"
                                    render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Amount Received (INR)</FormLabel>
                                        <FormControl>
                                            <Input type="number" placeholder="0.00" {...field} onChange={e => field.onChange(parseFloat(e.target.value) || 0)} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <Separator />
                        
                        <div className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span>₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                             {igst > 0 && <div className="flex justify-between">
                                <span className="text-muted-foreground">IGST ({igst}%)</span>
                                <span>₹{igstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>}
                            {cgst > 0 && <div className="flex justify-between">
                                <span className="text-muted-foreground">CGST ({cgst}%)</span>
                                <span>₹{cgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>}
                            {sgst > 0 && <div className="flex justify-between">
                                <span className="text-muted-foreground">SGST ({sgst}%)</span>
                                <span>₹{sgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>}
                            <Separator />
                             <div className="flex justify-between font-bold text-lg">
                                <span>Total</span>
                                <span>₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                             <div className="flex justify-between">
                                <span className="text-muted-foreground">Amount Paid</span>
                                <span>- ₹{amountPaid.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                            <Separator />
                            <div className={cn("flex justify-between font-bold text-2xl", amountDue > 0 ? "text-destructive" : "text-primary")}>
                                <span>Amount Due</span>
                                <span>₹{amountDue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" type="button" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <PlusCircle className="mr-2 h-4 w-4" />
              )}
              Create Invoice
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

    
