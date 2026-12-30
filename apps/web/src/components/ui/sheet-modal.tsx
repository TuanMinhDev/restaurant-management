import { Drawer, Modal } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import type { ReactNode } from 'react';
import classes from './sheet-modal.module.css';

const MOBILE_QUERY = '(max-width: 47.99em)';

interface SheetModalProps {
  title: string;
  size: number;
  isTitleHidden?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function SheetModal({ title, size, isTitleHidden, onClose, children }: SheetModalProps) {
  const isMobile = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false });
  return isMobile ? (
    <Drawer
      opened
      onClose={onClose}
      position="bottom"
      size="92%"
      title={title}
      classNames={{ content: classes.sheet, title: classes.title }}
      closeButtonProps={{ 'aria-label': 'Đóng' }}
    >
      {children}
    </Drawer>
  ) : (
    <Modal
      opened
      onClose={onClose}
      title={title}
      size={size}
      classNames={{ title: isTitleHidden ? classes.hiddenTitle : undefined }}
    >
      {children}
    </Modal>
  );
}
