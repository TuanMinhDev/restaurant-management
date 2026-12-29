-- Đổi ca và nghỉ phép (26/12/2026). Chỉ tạo bảng mới, không đổi bảng cũ.
-- Rút người khỏi ca thì yêu cầu đổi ca của dòng đó xóa theo (CASCADE).

-- CreateTable
CREATE TABLE `shift_swaps` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `requester_id` INTEGER NOT NULL,
    `coworker_id` INTEGER NOT NULL,
    `source_assignment_id` INTEGER NOT NULL,
    `target_assignment_id` INTEGER NULL,
    `reason` VARCHAR(255) NOT NULL,
    `status` ENUM('PENDING_COWORKER', 'PENDING_MANAGER', 'APPROVED', 'DECLINED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING_COWORKER',
    `reviewed_by_id` INTEGER NULL,
    `review_note` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `shift_swaps_status_idx`(`status`),
    INDEX `shift_swaps_requester_id_idx`(`requester_id`),
    INDEX `shift_swaps_coworker_id_idx`(`coworker_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `leave_requests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `type` ENUM('ANNUAL', 'SICK', 'URGENT', 'UNPAID') NOT NULL,
    `start_date` CHAR(10) NOT NULL,
    `end_date` CHAR(10) NOT NULL,
    `reason` VARCHAR(255) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `reviewed_by_id` INTEGER NULL,
    `review_note` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `leave_requests_user_id_status_idx`(`user_id`, `status`),
    INDEX `leave_requests_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `shift_swaps` ADD CONSTRAINT `shift_swaps_requester_id_fkey` FOREIGN KEY (`requester_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shift_swaps` ADD CONSTRAINT `shift_swaps_coworker_id_fkey` FOREIGN KEY (`coworker_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shift_swaps` ADD CONSTRAINT `shift_swaps_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shift_swaps` ADD CONSTRAINT `shift_swaps_source_assignment_id_fkey` FOREIGN KEY (`source_assignment_id`) REFERENCES `shift_assignments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shift_swaps` ADD CONSTRAINT `shift_swaps_target_assignment_id_fkey` FOREIGN KEY (`target_assignment_id`) REFERENCES `shift_assignments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `leave_requests` ADD CONSTRAINT `leave_requests_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `leave_requests` ADD CONSTRAINT `leave_requests_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
