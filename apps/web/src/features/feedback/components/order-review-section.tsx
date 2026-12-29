import { Button, Rating, Stack, Text, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { orderReviewSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { QueryState } from '@/components/ui/query-state';
import { Section } from '@/components/ui/section';
import { useServiceFormMutation } from '@/features/service/hooks/use-service-mutation';
import { feedbackApi } from '../api/feedback.api';
import { useMyReview } from '../hooks/use-feedback';

type ReviewFormValues = { orderId: number; rating: number; comment: string };

function ReviewForm({ orderId }: { orderId: number }) {
  const form = useForm<ReviewFormValues>({
    initialValues: { orderId, rating: 0, comment: '' },
    validate: zod4Resolver(orderReviewSchema),
  });
  const create = useServiceFormMutation(form, {
    mutationFn: async (values: ReviewFormValues) => {
      await feedbackApi.createReview(values);
    },
    successMessage: 'Cảm ơn bạn đã đánh giá',
  });
  return (
    <form onSubmit={form.onSubmit((values) => create.mutate(values))} noValidate>
      <Stack gap="sm">
        <Rating size="lg" value={form.values.rating} onChange={(rating) => form.setFieldValue('rating', rating)} />
        {form.errors.rating && (
          <Text size="xs" c="red">
            {form.errors.rating}
          </Text>
        )}
        <Textarea
          aria-label="Nhận xét"
          placeholder="Món ăn và phục vụ thế nào?"
          autosize
          minRows={2}
          {...form.getInputProps('comment')}
        />
        <Button type="submit" w="fit-content" loading={create.isPending}>
          Gửi đánh giá
        </Button>
      </Stack>
    </form>
  );
}

export function OrderReviewSection({ orderId }: { orderId: number }) {
  const query = useMyReview(orderId);
  return (
    <Section title="Đánh giá của bạn">
      <QueryState query={query}>
        {(review) =>
          review ? (
            <Stack gap="xs">
              <Rating value={review.rating} readOnly />
              {review.comment && <Text size="sm">{review.comment}</Text>}
              {review.reply && (
                <Text size="sm" c="dimmed">
                  Cửa hàng trả lời: {review.reply}
                </Text>
              )}
            </Stack>
          ) : (
            <ReviewForm orderId={orderId} />
          )
        }
      </QueryState>
    </Section>
  );
}
