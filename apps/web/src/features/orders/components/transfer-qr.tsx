import { ActionIcon, CopyButton, Text } from '@mantine/core';
import { type BankAccount, buildVietQrPayload, findBank, formatCurrency } from '@restaurant/shared';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { QrCode } from '@/components/ui/qr-code';
import classes from './transfer-qr.module.css';

interface TransferQrProps {
  bankAccount: BankAccount;
  amount: number;
  content: string;
  note?: string;
}

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={classes.row}>
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <span className={classes.value}>
        <Text component="span" size="sm" fw={700}>
          {value}
        </Text>
        <CopyButton value={value}>
          {({ copied, copy }) => (
            <ActionIcon variant="subtle" size="sm" onClick={copy} aria-label={`Sao chép ${label.toLowerCase()}`}>
              {copied ? <IconCheck size={15} /> : <IconCopy size={15} />}
            </ActionIcon>
          )}
        </CopyButton>
      </span>
    </div>
  );
}

export function TransferQr({ bankAccount, amount, content, note }: TransferQrProps) {
  const bank = findBank(bankAccount.bankName);
  return (
    <div className={classes.card}>
      <div className={classes.header}>
        <Text ff="heading" fw={700} fz={18}>
          {bank ? 'Quét mã để chuyển khoản' : 'Chuyển khoản theo thông tin dưới đây'}
        </Text>
        <Text ff="heading" fw={700} fz={24} lh={1.1}>
          {formatCurrency(amount)}
        </Text>
      </div>
      <div className={classes.body}>
        {bank && (
          <div className={classes.code}>
            <QrCode
              value={buildVietQrPayload({ bin: bank.bin, accountNumber: bankAccount.accountNumber, amount, content })}
              label={`Mã QR chuyển ${formatCurrency(amount)} tới ${bankAccount.accountName}`}
            />
            <Text size="xs" c="dimmed" ta="center" mt={6}>
              Mở app ngân hàng, chọn Quét QR
            </Text>
          </div>
        )}
        <div className={classes.details}>
          <CopyRow label="Ngân hàng" value={bankAccount.bankName} />
          <CopyRow label="Số tài khoản" value={bankAccount.accountNumber} />
          <CopyRow label="Chủ tài khoản" value={bankAccount.accountName} />
          <CopyRow label="Số tiền" value={String(amount)} />
          <CopyRow label="Nội dung" value={content} />
          {note && (
            <Text size="xs" c="dimmed" mt={4}>
              {note}
            </Text>
          )}
        </div>
      </div>
    </div>
  );
}
