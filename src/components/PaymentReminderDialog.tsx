'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import type { StoredInvoice } from '@/lib/schemas';
import { doc } from 'firebase/firestore';

interface PaymentReminderDialogProps {
  invoice: any; // Using any because StoredInvoice has Timestamp which is not serializable
  invoiceNumber: string;
  amountDue: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PaymentReminderDialog({
  invoice,
  invoiceNumber,
  amountDue,
  open,
  onOpenChange,
}: PaymentReminderDialogProps) {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useAuth();
  
  const settingsRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, `agencies/${user.uid}`);
  }, [firestore, user]);
  const { data: settings } = useDoc(settingsRef);


  const handleSendReminder = () => {
    // In a real app, this would trigger a backend service to send an email.
    // Here, we'll just simulate it with a toast.
    toast({
      title: 'Reminder Sent!',
      description: `A payment reminder for ${invoiceNumber} has been sent to ${invoice.customer}.`,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send Payment Reminder</DialogTitle>
          <DialogDescription>
            You are about to send a payment reminder for invoice <strong>{invoiceNumber}</strong> to <strong>{invoice.customer}</strong>.
          </DialogDescription>
        </DialogHeader>
        <div className="my-4 p-4 bg-muted rounded-md text-sm">
          <p className="font-semibold">Reminder Details:</p>
          <p><strong>Amount Due:</strong> <span className="font-bold text-destructive">₹{amountDue.toLocaleString('en-IN')}</span></p>
          <p><strong>Due Date:</strong> {invoice.dueDate ? invoice.dueDate.toDate().toLocaleDateString() : 'N/A'}</p>
          <br/>
          <p className="text-xs text-muted-foreground">
            A standard reminder email will be sent from {settings?.companyEmail || 'your company email'}.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSendReminder}>
            Send Reminder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
