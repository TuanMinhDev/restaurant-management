-- Quyền kho và mua hàng (27/12/2026): thêm 8 quyền, vai trò Nhân viên kho và một kho bán hàng cho mỗi chi nhánh đang có.
-- INSERT IGNORE nên chạy lại không lỗi. DB mới chưa có vai trò thì seed sẽ cấp.

INSERT IGNORE INTO `permissions` (`code`) VALUES ('inventory.view'), ('inventory.manage'), ('inventory.approve'), ('inventory.catalog'), ('recipe.manage'), ('purchase.manage'), ('purchase.approve'), ('payable.manage');

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r JOIN `permissions` p ON p.`code` IN ('inventory.view', 'inventory.manage', 'inventory.approve', 'inventory.catalog', 'recipe.manage', 'purchase.manage', 'purchase.approve', 'payable.manage')
WHERE r.`code` = 'ADMIN';

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r JOIN `permissions` p ON p.`code` IN ('inventory.view', 'inventory.manage', 'inventory.approve', 'purchase.manage', 'purchase.approve', 'payable.manage')
WHERE r.`code` = 'MANAGER';

INSERT IGNORE INTO `roles` (`code`, `name`, `description`, `is_system`, `updated_at`)
SELECT 'STOREKEEPER', 'Nhân viên kho', 'Lập phiếu kho, kiểm kê và đặt hàng', true, CURRENT_TIMESTAMP(3)
FROM `roles` WHERE `code` = 'ADMIN';

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `roles` r
JOIN `permissions` p ON p.`code` IN ('inventory.view', 'inventory.manage', 'purchase.manage', 'branch.view')
WHERE r.`code` = 'STOREKEEPER';

INSERT INTO `warehouses` (`code`, `name`, `branch_id`, `is_sales_default`)
SELECT CONCAT('KHO-', b.`id`), LEFT(CONCAT('Kho ', b.`name`), 120), b.`id`, true FROM `branches` b
WHERE NOT EXISTS (SELECT 1 FROM `warehouses` w WHERE w.`branch_id` = b.`id`);
