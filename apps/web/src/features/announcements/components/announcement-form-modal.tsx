import { Select, Switch, TextInput, Textarea } from '@mantine/core';
import { useForm } from '@mantine/form';
import { type AnnouncementInput, announcementSchema } from '@restaurant/shared';
import { zod4Resolver } from 'mantine-form-zod-resolver';
import { FormModal } from '@/components/ui/form-modal';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import { useWorkBranch } from '@/features/branches/hooks/use-branches';
import { useWorkforceFormMutation } from '@/features/workforce/hooks/use-workforce-mutation';
import { toOptions } from '@/lib/to-options';
import { announcementApi } from '../api/announcement.api';

const ALL_BRANCHES = 'all';

type AnnouncementFormValues = { target: string; title: string; body: string; isPinned: boolean };

const toInput = ({ target, ...values }: AnnouncementFormValues): AnnouncementInput => ({
  ...values,
  branchId: target === ALL_BRANCHES ? null : Number(target),
});

export function AnnouncementFormModal({ onClose }: { onClose: () => void }) {
  const { data: user } = useCurrentUser();
  const { branches, requiredBranch } = useWorkBranch();
  const canSendToAll = Boolean(user?.hasAllBranches);
  const form = useForm<AnnouncementFormValues>({
    initialValues: {
      target: canSendToAll ? ALL_BRANCHES : String(requiredBranch?.id ?? ''),
      title: '',
      body: '',
      isPinned: false,
    },
    validate: (values) => ({
      ...zod4Resolver(announcementSchema)(toInput(values)),
      ...(!values.target && { target: 'Chọn nơi nhận' }),
    }),
  });
  const create = useWorkforceFormMutation(form, {
    mutationFn: (values: AnnouncementFormValues) => announcementApi.create(toInput(values)),
    successMessage: 'Đã đăng thông báo',
    onSuccess: onClose,
  });
  return (
    <FormModal
      title="Đăng thông báo"
      submitLabel="Đăng"
      isSubmitting={create.isPending}
      onSubmit={form.onSubmit((values) => create.mutate(values))}
      onClose={onClose}
    >
      <Select
        label="Gửi tới"
        allowDeselect={false}
        data={[...(canSendToAll ? [{ value: ALL_BRANCHES, label: 'Tất cả chi nhánh' }] : []), ...toOptions(branches)]}
        {...form.getInputProps('target')}
      />
      <TextInput label="Tiêu đề" {...form.getInputProps('title')} />
      <Textarea label="Nội dung" autosize minRows={4} maxRows={12} {...form.getInputProps('body')} />
      <Switch label="Ghim lên đầu" {...form.getInputProps('isPinned', { type: 'checkbox' })} />
    </FormModal>
  );
}
