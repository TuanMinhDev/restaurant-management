-- Bàn giao ca (26/12/2026). Chỉ tạo bảng mới, không đổi bảng cũ.
-- open_order_codes: mã các đơn chưa xong, chụp lại lúc bàn giao.

-- CreateTable
CREATE TABLE `handovers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `from_user_id` INTEGER NOT NULL,
    `to_user_id` INTEGER NOT NULL,
    `shift_name` VARCHAR(80) NOT NULL,
    `opening_cash` INTEGER NOT NULL,
    `closing_cash` INTEGER NOT NULL,
    `open_order_codes` JSON NOT NULL,
    `inventory_note` VARCHAR(500) NULL,
    `equipment_note` VARCHAR(500) NULL,
    `issue_note` VARCHAR(500) NULL,
    `status` ENUM('PENDING', 'ACCEPTED', 'DISPUTED') NOT NULL DEFAULT 'PENDING',
    `response_note` VARCHAR(255) NULL,
    `responded_at` DATETIME(3) NULL,
    `reviewed_by_id` INTEGER NULL,
    `review_note` VARCHAR(255) NULL,
    `reviewed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `handovers_branch_id_created_at_idx`(`branch_id`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `handovers` ADD CONSTRAINT `handovers_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `handovers` ADD CONSTRAINT `handovers_from_user_id_fkey` FOREIGN KEY (`from_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `handovers` ADD CONSTRAINT `handovers_to_user_id_fkey` FOREIGN KEY (`to_user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `handovers` ADD CONSTRAINT `handovers_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
