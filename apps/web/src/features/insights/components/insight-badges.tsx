import {
  ANOMALY_SEVERITY_LABELS,
  MENU_CLASSES,
  MENU_CLASS_RULES,
  type MenuClass,
  STAFFING_LEVEL_LABELS,
} from '@restaurant/shared';
import { createStatusBadge } from '@/components/ui/status-badge';

export const AnomalySeverityBadge = createStatusBadge(ANOMALY_SEVERITY_LABELS, {
  WARNING: 'turmeric',
  CRITICAL: 'red',
});

export const StaffingLevelBadge = createStatusBadge(STAFFING_LEVEL_LABELS, {
  UNDER: 'red',
  ENOUGH: 'leaf',
  OVER: 'turmeric',
});

const MENU_CLASS_LABELS = Object.fromEntries(
  MENU_CLASSES.map((menuClass) => [menuClass, MENU_CLASS_RULES[menuClass].label]),
) as Record<MenuClass, string>;

export const MenuClassBadge = createStatusBadge(MENU_CLASS_LABELS, {
  STAR: 'leaf',
  PLOWHORSE: 'blue',
  PUZZLE: 'turmeric',
  DOG: 'gray',
});
