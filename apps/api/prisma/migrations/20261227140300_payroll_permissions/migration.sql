-- Quyền KPI và lương (27/12/2026): thêm 4 quyền, quản lý được đánh giá và lập bảng lương, chỉ Admin duyệt lương.
-- INSERT IGNORE nên chạy lại không lỗi.

INSERT IGNORE INTO `permissions` (`code`) VALUES ('kpi.template'), ('kpi.review'), ('payroll.manage'), ('payroll.approve');

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r JOIN `permissions` p ON p.`code` IN ('kpi.template', 'kpi.review', 'payroll.manage', 'payroll.approve')
WHERE r.`code` = 'ADMIN';

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r JOIN `permissions` p ON p.`code` IN ('kpi.review', 'payroll.manage')
WHERE r.`code` = 'MANAGER';
