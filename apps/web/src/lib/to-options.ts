import type { Reference } from '@restaurant/shared';

export const toOptions = (items: Pick<Reference, 'id' | 'name'>[]) =>
  items.map(({ id, name }) => ({ value: String(id), label: name }));

export const labelsToOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
