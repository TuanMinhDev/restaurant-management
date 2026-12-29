import { TextInput, type TextInputProps } from '@mantine/core';
import { useDebouncedCallback } from '@mantine/hooks';
import { IconSearch } from '@tabler/icons-react';

const DEBOUNCE_MS = 300;

interface SearchInputProps extends Omit<TextInputProps, 'onChange' | 'value'> {
  onSearch: (value: string) => void;
}

export function SearchInput({ onSearch, placeholder, ...props }: SearchInputProps) {
  const search = useDebouncedCallback(onSearch, DEBOUNCE_MS);
  return (
    <TextInput
      type="search"
      placeholder={placeholder}
      aria-label={placeholder}
      leftSection={<IconSearch size={16} />}
      onChange={(event) => search(event.currentTarget.value)}
      {...props}
    />
  );
}
