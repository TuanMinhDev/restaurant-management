-- KPI (27/12/2026): mẫu theo vị trí có phiên bản, phiếu đánh giá theo tháng và khiếu nại. Chỉ tạo bảng mới, không đổi bảng cũ.
-- kpi_review_items chép lại tiêu chí lúc lập phiếu nên sửa mẫu không làm đổi kết quả cũ.

-- CreateTable
CREATE TABLE `kpi_templates` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `position_id` INTEGER NOT NULL,
    `version` INTEGER NOT NULL,
    `is_current` BOOLEAN NOT NULL DEFAULT true,
    `bonus_amount` INTEGER NOT NULL DEFAULT 0,
    `created_by_id` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `kpi_templates_position_id_version_key`(`position_id`, `version`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kpi_criteria` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `template_id` INTEGER NOT NULL,
    `metric` ENUM('ORDERS_HANDLED', 'ITEMS_COOKED', 'AVERAGE_COOK_MINUTES', 'REMAKE_RATE', 'ATTENDANCE_RATE', 'ON_TIME_RATE', 'WORKED_HOURS', 'CHECKLIST_DONE', 'STOCKTAKE_ACCURACY', 'BRANCH_REVENUE', 'MANUAL_SCORE') NOT NULL,
    `label` VARCHAR(120) NOT NULL,
    `weight` INTEGER NOT NULL,
    `target` DECIMAL(14, 2) NOT NULL,

    INDEX `kpi_criteria_template_id_idx`(`template_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kpi_reviews` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `month` CHAR(7) NOT NULL,
    `template_id` INTEGER NOT NULL,
    `status` ENUM('DRAFT', 'PUBLISHED', 'LOCKED') NOT NULL DEFAULT 'DRAFT',
    `score` DECIMAL(5, 2) NULL,
    `bonus_amount` INTEGER NOT NULL DEFAULT 0,
    `comment` VARCHAR(1000) NULL,
    `goals` VARCHAR(1000) NULL,
    `reviewed_by_id` INTEGER NULL,
    `published_at` DATETIME(3) NULL,
    `acknowledged_at` DATETIME(3) NULL,
    `employee_reply` VARCHAR(1000) NULL,
    `appeal_reason` VARCHAR(500) NULL,
    `appeal_status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NULL,
    `appeal_response` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `kpi_reviews_user_id_month_idx`(`user_id`, `month`),
    UNIQUE INDEX `kpi_reviews_branch_id_user_id_month_key`(`branch_id`, `user_id`, `month`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kpi_review_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `review_id` INTEGER NOT NULL,
    `metric` ENUM('ORDERS_HANDLED', 'ITEMS_COOKED', 'AVERAGE_COOK_MINUTES', 'REMAKE_RATE', 'ATTENDANCE_RATE', 'ON_TIME_RATE', 'WORKED_HOURS', 'CHECKLIST_DONE', 'STOCKTAKE_ACCURACY', 'BRANCH_REVENUE', 'MANUAL_SCORE') NOT NULL,
    `label` VARCHAR(120) NOT NULL,
    `weight` INTEGER NOT NULL,
    `target` DECIMAL(14, 2) NOT NULL,
    `actual` DECIMAL(14, 2) NULL,
    `score` DECIMAL(5, 2) NULL,
    `note` VARCHAR(255) NULL,

    INDEX `kpi_review_items_review_id_idx`(`review_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `kpi_templates` ADD CONSTRAINT `kpi_templates_position_id_fkey` FOREIGN KEY (`position_id`) REFERENCES `positions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpi_templates` ADD CONSTRAINT `kpi_templates_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpi_criteria` ADD CONSTRAINT `kpi_criteria_template_id_fkey` FOREIGN KEY (`template_id`) REFERENCES `kpi_templates`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpi_reviews` ADD CONSTRAINT `kpi_reviews_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpi_reviews` ADD CONSTRAINT `kpi_reviews_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpi_reviews` ADD CONSTRAINT `kpi_reviews_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpi_reviews` ADD CONSTRAINT `kpi_reviews_template_id_fkey` FOREIGN KEY (`template_id`) REFERENCES `kpi_templates`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `kpi_review_items` ADD CONSTRAINT `kpi_review_items_review_id_fkey` FOREIGN KEY (`review_id`) REFERENCES `kpi_reviews`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
