-- Bên giao hàng (29/12/2026): đơn giao ghi rõ Grab hay Xanh SM, bỏ phần người giao của quán.
-- CÓ XÓA: bảng deliveries, vai trò SHIPPER, quyền delivery.manage và delivery.run. Tài khoản từng là người giao vẫn còn nhưng không còn quyền nội bộ.
-- Khoản nộp tiền thu hộ cũ chuyển thành thu khác để số tiền trong ca không đổi.

ALTER TABLE `orders` ADD COLUMN `delivery_partner` ENUM('GRAB', 'XANH_SM') NULL;

DROP TABLE `deliveries`;

UPDATE `cash_movements` SET `kind` = 'CASH_IN' WHERE `kind` = 'COD';
ALTER TABLE `cash_movements` MODIFY `kind` ENUM('CASH_IN', 'CASH_OUT') NOT NULL;

DELETE FROM `user_roles` WHERE `role_id` IN (SELECT `id` FROM `roles` WHERE `code` = 'SHIPPER');
DELETE FROM `roles` WHERE `code` = 'SHIPPER';
DELETE FROM `permissions` WHERE `code` IN ('delivery.manage', 'delivery.run');
