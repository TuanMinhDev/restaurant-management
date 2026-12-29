import { Button, Group, TextInput } from '@mantine/core';
import { useState } from 'react';
import type { Benefits } from '../hooks/use-benefits';

export function VoucherField({ benefits }: { benefits: Benefits }) {
  const { voucherCode, voucherError, applyVoucher } = benefits;
  const [code, setCode] = useState('');
  const isApplied = voucherCode !== null;
  return (
    <Group align="flex-start" gap="xs" wrap="nowrap">
      <TextInput
        flex={1}
        aria-label="Mã giảm giá"
        placeholder="Mã giảm giá"
        value={isApplied ? voucherCode : code}
        readOnly={isApplied}
        error={voucherError}
        onChange={(event) => setCode(event.currentTarget.value.toUpperCase())}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          applyVoucher(code);
        }}
      />
      {isApplied ? (
        <Button
          variant="default"
          onClick={() => {
            setCode('');
            applyVoucher(null);
          }}
        >
          Bỏ mã
        </Button>
      ) : (
        <Button variant="light" disabled={!code.trim()} onClick={() => applyVoucher(code)}>
          Áp dụng
        </Button>
      )}
    </Group>
  );
}
