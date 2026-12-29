-- Vận hành cửa hàng (27/12/2026): công việc, sự cố, thiết bị, bảo trì và chi phí. Chỉ tạo bảng mới, không đổi dữ liệu cũ.

-- CreateTable
CREATE TABLE `tasks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `description` VARCHAR(1000) NULL,
    `priority` ENUM('LOW', 'NORMAL', 'HIGH') NOT NULL DEFAULT 'NORMAL',
    `status` ENUM('TODO', 'DOING', 'DONE', 'CANCELLED') NOT NULL DEFAULT 'TODO',
    `assignee_id` INTEGER NULL,
    `due_at` DATETIME(3) NULL,
    `completion_note` VARCHAR(500) NULL,
    `created_by_id` INTEGER NOT NULL,
    `completed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `tasks_branch_id_status_due_at_idx`(`branch_id`, `status`, `due_at`),
    INDEX `tasks_assignee_id_status_idx`(`assignee_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `incidents` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `asset_id` INTEGER NULL,
    `kind` ENUM('EQUIPMENT', 'FOOD_SAFETY', 'CUSTOMER', 'SECURITY', 'INJURY', 'OTHER') NOT NULL,
    `severity` ENUM('MINOR', 'MAJOR', 'CRITICAL') NOT NULL,
    `title` VARCHAR(160) NOT NULL,
    `description` VARCHAR(1000) NOT NULL,
    `occurred_at` DATETIME(3) NOT NULL,
    `status` ENUM('OPEN', 'PROCESSING', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    `reporter_id` INTEGER NOT NULL,
    `assignee_id` INTEGER NULL,
    `resolution` VARCHAR(1000) NULL,
    `resolved_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `incidents_branch_id_status_idx`(`branch_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `assets` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `code` VARCHAR(30) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `group_name` VARCHAR(80) NOT NULL,
    `serial_number` VARCHAR(80) NULL,
    `purchased_on` CHAR(10) NULL,
    `purchase_price` INTEGER NOT NULL DEFAULT 0,
    `warranty_until` CHAR(10) NULL,
    `status` ENUM('ACTIVE', 'BROKEN', 'REPAIRING', 'RETIRED') NOT NULL DEFAULT 'ACTIVE',
    `maintenance_days` INTEGER NULL,
    `next_maintenance_on` CHAR(10) NULL,
    `note` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `assets_code_key`(`code`),
    INDEX `assets_branch_id_status_idx`(`branch_id`, `status`),
    INDEX `assets_next_maintenance_on_idx`(`next_maintenance_on`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `maintenance_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `asset_id` INTEGER NOT NULL,
    `kind` ENUM('PERIODIC', 'REPAIR') NOT NULL,
    `performed_on` CHAR(10) NOT NULL,
    `vendor` VARCHAR(120) NULL,
    `cost` INTEGER NOT NULL DEFAULT 0,
    `note` VARCHAR(500) NOT NULL,
    `created_by_id` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `maintenance_logs_asset_id_performed_on_idx`(`asset_id`, `performed_on`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `expenses` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `category` ENUM('RENT', 'UTILITIES', 'MARKETING', 'MAINTENANCE', 'SUPPLIES', 'TAX_FEE', 'DELIVERY', 'OTHER') NOT NULL,
    `amount` INTEGER NOT NULL,
    `spent_on` CHAR(10) NOT NULL,
    `description` VARCHAR(255) NOT NULL,
    `vendor` VARCHAR(120) NULL,
    `method` ENUM('CASH', 'BANK_TRANSFER') NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `cash_movement_id` INTEGER NULL,
    `maintenance_id` INTEGER NULL,
    `created_by_id` INTEGER NOT NULL,
    `reviewed_by_id` INTEGER NULL,
    `review_note` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `expenses_cash_movement_id_key`(`cash_movement_id`),
    UNIQUE INDEX `expenses_maintenance_id_key`(`maintenance_id`),
    INDEX `expenses_branch_id_spent_on_idx`(`branch_id`, `spent_on`),
    INDEX `expenses_branch_id_status_idx`(`branch_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_assignee_id_fkey` FOREIGN KEY (`assignee_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tasks` ADD CONSTRAINT `tasks_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_asset_id_fkey` FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_reporter_id_fkey` FOREIGN KEY (`reporter_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_assignee_id_fkey` FOREIGN KEY (`assignee_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `assets` ADD CONSTRAINT `assets_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `maintenance_logs` ADD CONSTRAINT `maintenance_logs_asset_id_fkey` FOREIGN KEY (`asset_id`) REFERENCES `assets`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `maintenance_logs` ADD CONSTRAINT `maintenance_logs_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_cash_movement_id_fkey` FOREIGN KEY (`cash_movement_id`) REFERENCES `cash_movements`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_maintenance_id_fkey` FOREIGN KEY (`maintenance_id`) REFERENCES `maintenance_logs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `expenses` ADD CONSTRAINT `expenses_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
