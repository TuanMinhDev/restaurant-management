-- Quyền giai đoạn 5 (27/12/2026): thêm quyền ca tiền, bàn, giao hàng, khách hàng, vận hành, báo cáo và vai trò Giao hàng.
-- INSERT IGNORE nên chạy lại không lỗi. DB mới chưa có vai trò thì seed sẽ cấp.

INSERT IGNORE INTO `permissions` (`code`) VALUES ('cash.manage'), ('dining.config'), ('delivery.manage'), ('customer.view'), ('customer.manage'), ('feedback.manage'), ('task.manage'), ('incident.manage'), ('asset.manage'), ('expense.manage'), ('expense.approve'), ('report.view'), ('report.finance'), ('insight.view'), ('delivery.run'), ('promotion.manage');

INSERT INTO `roles` (`code`, `name`, `description`, `is_system`, `updated_at`)
SELECT 'SHIPPER', 'Giao hàng', 'Nhận đơn và giao cho khách', true, NOW(3) FROM DUAL
WHERE EXISTS (SELECT 1 FROM `roles` WHERE `code` = 'ADMIN') AND NOT EXISTS (SELECT 1 FROM `roles` WHERE `code` = 'SHIPPER');

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r JOIN `permissions` p ON p.`code` IN ('cash.manage', 'dining.config', 'delivery.manage', 'customer.view', 'customer.manage', 'feedback.manage', 'task.manage', 'incident.manage', 'asset.manage', 'expense.manage', 'expense.approve', 'report.view', 'report.finance', 'insight.view', 'delivery.run', 'promotion.manage')
WHERE r.`code` = 'ADMIN';

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r JOIN `permissions` p ON p.`code` IN ('cash.manage', 'dining.config', 'delivery.manage', 'customer.view', 'customer.manage', 'feedback.manage', 'task.manage', 'incident.manage', 'asset.manage', 'expense.manage', 'expense.approve', 'report.view', 'report.finance', 'insight.view')
WHERE r.`code` = 'MANAGER';

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r JOIN `permissions` p ON p.`code` IN ('delivery.manage', 'incident.manage')
WHERE r.`code` = 'STAFF';

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r JOIN `permissions` p ON p.`code` IN ('delivery.run')
WHERE r.`code` = 'SHIPPER';
