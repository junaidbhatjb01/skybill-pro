'use client';

import Link from 'next/link';
import { PlusCircle, Loader2, Trash2, Wallet } from 'lucide-react';
import { useAuth, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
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
import { useToast } from '@/hooks/use-toast';
import AddExpenseForm from './add-expense-form';
import { collection, doc } from 'firebase/firestore';
import { deleteDocumentNonBlocking } from '@/firebase';

export default function ExpensesPage() {
  const firestore = useFirestore();
  const { user } = useAuth();
  const { toast } = useToast();

  const expensesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, `agencies/${user.uid}/expenses`);
  }, [firestore, user]);
  const { data: expenses, isLoading } = useCollection(expensesQuery);

  const agencyUserQuery = useMemoFirebase(() => {
    if (!user) return null;
    return doc(firestore, `agencies/${user.uid}`);
  }, [firestore, user]);
  const { data: agencyUser } = useDoc(agencyUserQuery);
  const currentUserIsAdmin = agencyUser?.role === 'admin';

  const handleDelete = (expenseId: string) => {
    if (!user) return;
    const expenseDoc = doc(firestore, `agencies/${user.uid}/expenses`, expenseId);
    deleteDocumentNonBlocking(expenseDoc);
    toast({
      title: 'Expense Deleted',
      description: 'The expense has been successfully removed.',
    });
  };

  if (!currentUserIsAdmin) {
    return (
      <div>
        <PageHeader title="Add New Expense" description="Fill out the details for a new expense entry." />
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>New Expense</CardTitle>
            <CardDescription>This will be submitted for admin review.</CardDescription>
          </CardHeader>
          <CardContent>
            <AddExpenseForm />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Admin View
  return (
    <div>
      <PageHeader title="Expenses" description="Manage all your agency's expenses.">
        <Button asChild>
          <Link href="/expenses/new">
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Expense
          </Link>
        </Button>
      </PageHeader>
      <Card>
        <CardHeader>
          <CardTitle>Expense Log</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Amount (INR)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : expenses && expenses.length > 0 ? (
                expenses.map(expense => (
                  <TableRow key={expense.id}>
                    <TableCell>{expense.expenseDate.toDate().toLocaleDateString()}</TableCell>
                    <TableCell className="font-medium">{expense.description}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{expense.category.charAt(0).toUpperCase() + expense.category.slice(1)}</Badge>
                    </TableCell>
                    <TableCell className="text-right">₹{expense.amount.toLocaleString('en-IN')}</TableCell>
                    <TableCell className="text-right">
                       <AlertDialog>
                          <AlertDialogTrigger asChild>
                             <Button variant="destructive" size="icon">
                                <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete this expense record.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(expense.id)}>
                                Continue
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                     <div className="flex flex-col items-center gap-2">
                        <Wallet className="h-8 w-8 text-muted-foreground" />
                        <p>No expenses logged yet.</p>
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
