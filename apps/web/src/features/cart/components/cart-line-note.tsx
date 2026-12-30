import { TextInput, UnstyledButton } from '@mantine/core';
import { IconPencil } from '@tabler/icons-react';
import { useState } from 'react';
import { ITEM_NOTE_MAX_LENGTH } from '../lib/cart-items';
import classes from './cart-line-note.module.css';

interface CartLineNoteProps {
  productName: string;
  note: string | null;
  onChange: (note: string | null) => void;
}

export function CartLineNote({ productName, note, onChange }: CartLineNoteProps) {
  const [isEditing, setIsEditing] = useState(false);
  if (!isEditing) {
    return (
      <UnstyledButton
        className={classes.note}
        data-filled={note !== null || undefined}
        aria-label={note ? `Sửa ghi chú ${productName}: ${note}` : `Thêm ghi chú cho ${productName}`}
        onClick={() => setIsEditing(true)}
      >
        <IconPencil size={16} />
        <span>{note ?? 'Ghi chú món này'}</span>
      </UnstyledButton>
    );
  }
  return (
    <TextInput
      autoFocus
      className={classes.field}
      aria-label={`Ghi chú cho ${productName}`}
      placeholder="Ví dụ: để riêng đá"
      maxLength={ITEM_NOTE_MAX_LENGTH}
      defaultValue={note ?? ''}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.currentTarget.blur();
      }}
      onBlur={(event) => {
        setIsEditing(false);
        onChange(event.currentTarget.value.trim() || null);
      }}
    />
  );
}
