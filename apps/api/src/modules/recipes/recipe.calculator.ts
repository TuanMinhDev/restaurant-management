import { getDefaultOptions } from '@restaurant/shared';

export const getDefaultOptionNames = (
  groups: { minSelect: number; options: { name: string; isAvailable?: boolean }[] }[],
) => groups.flatMap((group) => getDefaultOptions(group).map(({ name }) => name));
