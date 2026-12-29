import type { Metadata } from 'next';
import { ExpenseView } from '@/features/expenses/components/expense-view';

export const metadata: Metadata = { title: 'Chi phí' };

export default function ExpensesPage() {
  return <ExpenseView />;
}
