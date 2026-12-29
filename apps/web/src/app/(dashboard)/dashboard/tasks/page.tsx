import type { Metadata } from 'next';
import { TaskView } from '@/features/tasks/components/task-view';

export const metadata: Metadata = { title: 'Công việc' };

export default function TasksPage() {
  return <TaskView />;
}
