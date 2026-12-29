import { ASSET_STATUS_LABELS } from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const AssetStatusBadge = createStatusBadge(ASSET_STATUS_LABELS, {
  ACTIVE: 'leaf',
  BROKEN: 'red',
  REPAIRING: 'turmeric',
  RETIRED: 'gray',
});
