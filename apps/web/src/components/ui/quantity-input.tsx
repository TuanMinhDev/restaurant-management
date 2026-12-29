import { NumberInput, type NumberInputProps } from '@mantine/core';

export function QuantityInput(props: NumberInputProps) {
  return (
    <NumberInput
      thousandSeparator="."
      decimalSeparator=","
      decimalScale={3}
      allowNegative={false}
      hideControls
      {...props}
    />
  );
}
