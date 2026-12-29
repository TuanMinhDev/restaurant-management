interface SelectableGroup<TOption> {
  minSelect: number;
  options: TOption[];
}

export const getDefaultOptions = <TOption extends { isAvailable?: boolean }>({
  minSelect,
  options,
}: SelectableGroup<TOption>) => options.filter(({ isAvailable = true }) => isAvailable).slice(0, minSelect);
