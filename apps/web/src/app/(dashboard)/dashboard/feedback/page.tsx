import type { Metadata } from 'next';
import { FeedbackView } from '@/features/feedback/components/feedback-view';

export const metadata: Metadata = { title: 'Phản hồi của khách' };

export default function FeedbackPage() {
  return <FeedbackView />;
}
