import { Button } from '@mantine/core';
import { IconPrinter, IconReceipt } from '@tabler/icons-react';
import { ROUTES } from '@/config/routes';

const DOCUMENTS = [
  { kind: 'labels', label: 'In tem ly', icon: IconPrinter },
  { kind: 'receipt', label: 'In hóa đơn', icon: IconReceipt },
] as const;

export function OrderPrintButtons({ orderId }: { orderId: number }) {
  return DOCUMENTS.map(({ kind, label, icon: Icon }) => (
    <Button
      key={kind}
      component="a"
      href={ROUTES.printOrder(orderId, kind)}
      target="_blank"
      rel="noreferrer"
      variant="default"
      leftSection={<Icon size={16} />}
    >
      {label}
    </Button>
  ));
}
