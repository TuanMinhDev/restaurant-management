import { Group, Select, TextInput } from '@mantine/core';
import {
  DELIVERY_PARTNERS,
  DELIVERY_PARTNER_LABELS,
  type DeliveryPartner,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  ORDER_TYPES,
  ORDER_TYPE_LABELS,
  type OrderQuery,
  type OrderStatus,
  type OrderType,
} from '@restaurant/shared';
import { SearchInput } from '@/components/ui/search-input';
import { WorkBranchSelect } from '@/features/branches/components/work-branch-select';

export type OrderFilterValues = Pick<OrderQuery, 'search' | 'status' | 'type' | 'deliveryPartner' | 'from' | 'to'>;

interface OrderFiltersProps {
  filters: OrderFilterValues;
  onChange: (changes: OrderFilterValues) => void;
}

export function OrderFilters({ filters, onChange }: OrderFiltersProps) {
  return (
    <Group mb="md" gap="sm">
      <SearchInput placeholder="Mã đơn, tên, số điện thoại" w={240} onSearch={(search) => onChange({ search })} />
      <WorkBranchSelect allowAll />
      <Select
        aria-label="Trạng thái"
        placeholder="Mọi trạng thái"
        clearable
        w={170}
        data={ORDER_STATUSES.map((value) => ({ value, label: ORDER_STATUS_LABELS[value] }))}
        value={filters.status ?? null}
        onChange={(status) => onChange({ status: (status as OrderStatus | null) ?? undefined })}
      />
      <Select
        aria-label="Hình thức"
        placeholder="Mọi hình thức"
        clearable
        w={150}
        data={ORDER_TYPES.map((value) => ({ value, label: ORDER_TYPE_LABELS[value] }))}
        value={filters.type ?? null}
        onChange={(type) => onChange({ type: (type as OrderType | null) ?? undefined })}
      />
      <Select
        aria-label="Bên giao"
        placeholder="Grab, Xanh SM"
        clearable
        w={150}
        data={DELIVERY_PARTNERS.map((value) => ({ value, label: DELIVERY_PARTNER_LABELS[value] }))}
        value={filters.deliveryPartner ?? null}
        onChange={(partner) => onChange({ deliveryPartner: (partner as DeliveryPartner | null) ?? undefined })}
      />
      <TextInput
        type="date"
        aria-label="Từ ngày"
        value={filters.from ?? ''}
        onChange={(event) => onChange({ from: event.currentTarget.value || undefined })}
      />
      <TextInput
        type="date"
        aria-label="Đến ngày"
        value={filters.to ?? ''}
        onChange={(event) => onChange({ to: event.currentTarget.value || undefined })}
      />
    </Group>
  );
}
