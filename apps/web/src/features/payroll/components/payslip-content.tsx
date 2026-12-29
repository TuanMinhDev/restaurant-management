import { Divider, SimpleGrid, Stack } from '@mantine/core';
import { PAY_TYPE_LABELS, PAY_TYPE_UNITS, type Payslip, formatCurrency, formatMinutes } from '@restaurant/shared';
import { DetailField } from '@/components/ui/detail-field';
import { SummaryRow } from '@/components/ui/summary-row';

export function PayslipContent({ payslip }: { payslip: Payslip }) {
  const { payType, baseRate } = payslip;
  return (
    <Stack>
      <SimpleGrid cols={{ base: 2, sm: 3 }}>
        <DetailField label="Cách tính lương" value={payType && PAY_TYPE_LABELS[payType]} />
        <DetailField
          label="Mức lương"
          value={payType && `${formatCurrency(baseRate)} mỗi ${PAY_TYPE_UNITS[payType]}`}
        />
        <DetailField label="Ca đủ công" value={String(payslip.workedShifts)} />
        <DetailField label="Giờ công" value={formatMinutes(payslip.workedMinutes)} />
        <DetailField label="Giờ làm thêm" value={formatMinutes(payslip.overtimeMinutes)} />
        <DetailField label="Ngày phép có lương" value={String(payslip.paidLeaveDays)} />
      </SimpleGrid>
      <Divider />
      <Stack gap={8}>
        {payslip.lines.map(({ label, amount }, index) => (
          <SummaryRow key={`${label}-${index}`} label={label} amount={amount} />
        ))}
        <Divider />
        <SummaryRow label="Thực nhận" amount={payslip.netPay} isTotal />
      </Stack>
    </Stack>
  );
}
