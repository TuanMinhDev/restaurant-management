import { Rating, Text, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type OrderReview, reviewReplySchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { feedbackApi } from '../api/feedback.api';

export function ReviewReplyModal({ review, onClose }: { review: OrderReview; onClose: () => void }) {
  const form = useForm({ initialValues: { reply: review.reply ?? '' }, validate: zod4Resolver(reviewReplySchema) });
  const reply = useServiceFormMutation(form, {
    mutationFn: (values: { reply: string }) => feedbackApi.replyToReview(review.id, values.reply),
    successMessage: 'Đã trả lời khách',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title={`Trả lời ${review.customerName}`}
      submitLabel="Gửi trả lời"
      isSubmitting={reply.isPending}
      onSubmit={form.onSubmit((values) => reply.mutate(values))}
      onClose={onClose}
    >
      <Rating value={review.rating} readOnly />
      {review.comment && <Text size="sm">{review.comment}</Text>}
      <Textarea label="Trả lời" autosize minRows={3} data-autofocus {...form.getInputProps('reply')} />
    </FormModal>
  );
}
