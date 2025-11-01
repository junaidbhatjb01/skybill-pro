
'use client';

import { useRouter } from 'next/navigation';
import AddExpenseForm from '../add-expense-form';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function AddExpensePage() {
  const router = useRouter();

  return (
    <div>
      <PageHeader title="Add New Expense" description="Fill out the details for a new expense entry." />
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>New Expense Details</CardTitle>
        </CardHeader>
        <CardContent>
          <AddExpenseForm onExpenseAdded={() => router.push('/expenses')} />
        </CardContent>
      </Card>
    </div>
  );
}
