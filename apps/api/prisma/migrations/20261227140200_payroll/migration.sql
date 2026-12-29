-- Lương (27/12/2026): mức lương theo thời điểm áp dụng, khoản cộng trừ, kỳ lương và phiếu lương. Chỉ tạo bảng mới, không đổi bảng cũ.
-- payslips giữ số liệu tại lúc tính, không đổi theo mức lương sửa sau.

-- CreateTable
CREATE TABLE `salary_profiles` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `user_id` INTEGER NOT NULL,
    `branch_id` INTEGER NOT NULL,
    `effective_from` CHAR(7) NOT NULL,
    `pay_type` ENUM('HOURLY', 'SHIFT', 'MONTHLY') NOT NULL,
    `base_rate` INTEGER NOT NULL,
    `standard_shifts` INTEGER NOT NULL DEFAULT 26,
    `overtime_percent` INTEGER NOT NULL DEFAULT 150,
    `created_by_id` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `salary_profiles_user_id_effective_from_key`(`user_id`, `effective_from`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `salary_allowances` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `profile_id` INTEGER NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `kind` ENUM('MONTHLY', 'PER_SHIFT') NOT NULL,
    `amount` INTEGER NOT NULL,

    INDEX `salary_allowances_profile_id_idx`(`profile_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payroll_adjustments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `month` CHAR(7) NOT NULL,
    `kind` ENUM('BONUS', 'REIMBURSEMENT', 'DEDUCTION', 'ADVANCE') NOT NULL,
    `amount` INTEGER NOT NULL,
    `reason` VARCHAR(255) NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    `created_by_id` INTEGER NOT NULL,
    `reviewed_by_id` INTEGER NULL,
    `review_note` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `payroll_adjustments_branch_id_month_status_idx`(`branch_id`, `month`, `status`),
    INDEX `payroll_adjustments_user_id_month_idx`(`user_id`, `month`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payrolls` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `branch_id` INTEGER NOT NULL,
    `month` CHAR(7) NOT NULL,
    `status` ENUM('DRAFT', 'PENDING', 'APPROVED', 'PAID') NOT NULL DEFAULT 'DRAFT',
    `total` INTEGER NOT NULL DEFAULT 0,
    `note` VARCHAR(255) NULL,
    `created_by_id` INTEGER NOT NULL,
    `approved_by_id` INTEGER NULL,
    `calculated_at` DATETIME(3) NOT NULL,
    `approved_at` DATETIME(3) NULL,
    `paid_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payrolls_branch_id_month_key`(`branch_id`, `month`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payslips` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `payroll_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `pay_type` ENUM('HOURLY', 'SHIFT', 'MONTHLY') NULL,
    `base_rate` INTEGER NOT NULL,
    `worked_shifts` INTEGER NOT NULL,
    `worked_minutes` INTEGER NOT NULL,
    `paid_leave_days` INTEGER NOT NULL,
    `overtime_minutes` INTEGER NOT NULL,
    `base_pay` INTEGER NOT NULL,
    `overtime_pay` INTEGER NOT NULL,
    `allowance_pay` INTEGER NOT NULL,
    `kpi_bonus` INTEGER NOT NULL,
    `additions` INTEGER NOT NULL,
    `deductions` INTEGER NOT NULL,
    `net_pay` INTEGER NOT NULL,
    `lines` JSON NOT NULL,
    `acknowledged_at` DATETIME(3) NULL,

    INDEX `payslips_user_id_idx`(`user_id`),
    UNIQUE INDEX `payslips_payroll_id_user_id_key`(`payroll_id`, `user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `salary_profiles` ADD CONSTRAINT `salary_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `salary_profiles` ADD CONSTRAINT `salary_profiles_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `salary_profiles` ADD CONSTRAINT `salary_profiles_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `salary_allowances` ADD CONSTRAINT `salary_allowances_profile_id_fkey` FOREIGN KEY (`profile_id`) REFERENCES `salary_profiles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payroll_adjustments` ADD CONSTRAINT `payroll_adjustments_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payroll_adjustments` ADD CONSTRAINT `payroll_adjustments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payroll_adjustments` ADD CONSTRAINT `payroll_adjustments_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payroll_adjustments` ADD CONSTRAINT `payroll_adjustments_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payrolls` ADD CONSTRAINT `payrolls_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payrolls` ADD CONSTRAINT `payrolls_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payrolls` ADD CONSTRAINT `payrolls_approved_by_id_fkey` FOREIGN KEY (`approved_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payslips` ADD CONSTRAINT `payslips_payroll_id_fkey` FOREIGN KEY (`payroll_id`) REFERENCES `payrolls`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payslips` ADD CONSTRAINT `payslips_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
