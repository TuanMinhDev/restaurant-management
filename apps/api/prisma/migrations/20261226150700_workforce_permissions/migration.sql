-- Quyền của nhóm nhân sự (26/12/2026): thêm 8 quyền và cấp cho vai trò ADMIN, MANAGER đang có.
-- INSERT IGNORE nên chạy lại không lỗi; vai trò khác không đổi. DB mới chưa có vai trò thì seed sẽ cấp.

INSERT IGNORE INTO `permissions` (`code`) VALUES
  ('employee.view'), ('employee.manage'), ('schedule.manage'), ('leave.review'),
  ('attendance.view'), ('attendance.manage'), ('timesheet.lock'), ('handover.view');

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id`
FROM `roles` r
JOIN `permissions` p ON p.`code` IN (
  'employee.view', 'employee.manage', 'schedule.manage', 'leave.review',
  'attendance.view', 'attendance.manage', 'timesheet.lock', 'handover.view'
)
WHERE r.`code` IN ('ADMIN', 'MANAGER');
