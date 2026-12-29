import type { FloorArea, FloorTable } from '@restaurant/shared';

export const listTables = (areas: FloorArea[]) =>
  areas.flatMap(({ tables }) => tables).filter(({ isActive }) => isActive);

export const toTableOptions = (areas: FloorArea[], accepts: (table: FloorTable) => boolean = () => true) =>
  areas.map(({ name, tables }) => ({
    group: name,
    items: tables
      .filter((table) => table.isActive && accepts(table))
      .map(({ id, name: tableName, seats }) => ({ value: String(id), label: `${tableName} (${seats} ghế)` })),
  }));
