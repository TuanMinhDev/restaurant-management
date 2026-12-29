-- Checklist mở cửa, trong ca, đóng cửa (27/12/2026). Chỉ tạo bảng mới, không đổi bảng cũ.
-- Bỏ một việc khỏi checklist chỉ đặt is_active = 0 để giữ lịch sử đã làm.
-- checklist_checks.date là ngày kinh doanh, tính từ 4 giờ sáng để ca đóng cửa qua nửa đêm vẫn thuộc ngày hôm trước.

-- CreateTable
CREATE TABLE `checklist_templates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `moment` ENUM('OPENING', 'IN_SHIFT', 'CLOSING') NOT NULL,
    `due_time` CHAR(5) NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `checklist_templates_branch_id_idx`(`branch_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `checklist_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `template_id` INTEGER NOT NULL,
    `label` VARCHAR(190) NOT NULL,
    `sort_order` INTEGER NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `checklist_checks` (
    `item_id` INTEGER NOT NULL,
    `date` CHAR(10) NOT NULL,
    `user_id` INTEGER NOT NULL,
    `note` VARCHAR(255) NULL,
    `checked_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`item_id`, `date`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `checklist_templates` ADD CONSTRAINT `checklist_templates_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `checklist_items` ADD CONSTRAINT `checklist_items_template_id_fkey` FOREIGN KEY (`template_id`) REFERENCES `checklist_templates`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `checklist_checks` ADD CONSTRAINT `checklist_checks_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `checklist_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `checklist_checks` ADD CONSTRAINT `checklist_checks_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Quyền mới: cấp cho vai trò ADMIN, MANAGER đang có; vai trò khác không đổi
INSERT IGNORE INTO `permissions` (`code`) VALUES ('checklist.manage');

INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id`
FROM `roles` r
JOIN `permissions` p ON p.`code` = 'checklist.manage'
WHERE r.`code` IN ('ADMIN', 'MANAGER');
