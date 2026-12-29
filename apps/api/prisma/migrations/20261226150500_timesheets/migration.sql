-- Bảng công tháng (26/12/2026). Chỉ tạo bảng mới, không đổi bảng cũ.
-- timesheet_entries là số đã chốt; tháng chưa chốt thì tính trực tiếp từ dữ liệu chấm công.

-- CreateTable
CREATE TABLE `timesheets` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `month` CHAR(7) NOT NULL,
    `status` ENUM('OPEN', 'LOCKED') NOT NULL DEFAULT 'OPEN',
    `locked_at` DATETIME(3) NULL,
    `locked_by_id` INTEGER NULL,
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `timesheets_branch_id_month_key`(`branch_id`, `month`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `timesheet_entries` (
    `timesheet_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `scheduled_shifts` INTEGER NOT NULL,
    `worked_shifts` INTEGER NOT NULL,
    `worked_minutes` INTEGER NOT NULL,
    `late_count` INTEGER NOT NULL,
    `early_count` INTEGER NOT NULL,
    `missing_count` INTEGER NOT NULL,
    `leave_days` INTEGER NOT NULL,

    INDEX `timesheet_entries_user_id_idx`(`user_id`),
    PRIMARY KEY (`timesheet_id`, `user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `timesheets` ADD CONSTRAINT `timesheets_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `timesheets` ADD CONSTRAINT `timesheets_locked_by_id_fkey` FOREIGN KEY (`locked_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `timesheet_entries` ADD CONSTRAINT `timesheet_entries_timesheet_id_fkey` FOREIGN KEY (`timesheet_id`) REFERENCES `timesheets`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `timesheet_entries` ADD CONSTRAINT `timesheet_entries_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
