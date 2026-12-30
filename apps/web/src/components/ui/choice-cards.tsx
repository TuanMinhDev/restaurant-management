import { Radio, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import classes from './choice-cards.module.css';

export interface Choice<Value extends string> {
  value: Value;
  label: string;
  description: string;
  icon: ReactNode;
  isDisabled?: boolean;
}

interface ChoiceCardsProps<Value extends string> {
  label: string;
  choices: Choice<Value>[];
  value: Value;
  onChange: (value: Value) => void;
}

export function ChoiceCards<Value extends string>({ label, choices, value, onChange }: ChoiceCardsProps<Value>) {
  return (
    <Radio.Group aria-label={label} value={value} onChange={(next) => onChange(next as Value)}>
      <div className={classes.grid}>
        {choices.map((choice) => (
          <Radio.Card
            key={choice.value}
            value={choice.value}
            disabled={choice.isDisabled}
            className={classes.card}
            aria-label={choice.label}
          >
            <span className={classes.icon}>{choice.icon}</span>
            <span className={classes.body}>
              <Text component="span" fw={700} display="block" c={choice.isDisabled ? 'gray.6' : undefined}>
                {choice.label}
              </Text>
              <Text component="span" size="sm" c="gray.7" display="block">
                {choice.description}
              </Text>
            </span>
            <Radio.Indicator />
          </Radio.Card>
        ))}
      </div>
    </Radio.Group>
  );
}
