export const CHECKLIST_MOMENTS = ['OPENING', 'IN_SHIFT', 'CLOSING'] as const;

export type ChecklistMoment = (typeof CHECKLIST_MOMENTS)[number];

export const CHECKLIST_MOMENT_LABELS: Record<ChecklistMoment, string> = {
  OPENING: 'Mở cửa',
  IN_SHIFT: 'Trong ca',
  CLOSING: 'Đóng cửa',
};
