import { Button, Group, Modal, type ModalProps, Stack } from '@mantine/core';
import type { FormEventHandler, ReactNode } from 'react';
import classes from './form-modal.module.css';

interface FormModalProps extends Pick<ModalProps, 'size'> {
  title: string;
  submitLabel?: string;
  canSubmit?: boolean;
  isSubmitting: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClose: () => void;
  children: ReactNode;
}

export function FormModal({
  title,
  submitLabel = 'Lưu',
  canSubmit = true,
  isSubmitting,
  onSubmit,
  onClose,
  size,
  children,
}: FormModalProps) {
  return (
    <Modal opened onClose={onClose} title={title} size={size}>
      <form onSubmit={onSubmit} noValidate>
        <Stack>
          {children}
          <Group justify="flex-end" mt="xs" className={classes.footer}>
            <Button variant="default" onClick={onClose}>
              Đóng
            </Button>
            {canSubmit && (
              <Button type="submit" loading={isSubmitting}>
                {submitLabel}
              </Button>
            )}
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
