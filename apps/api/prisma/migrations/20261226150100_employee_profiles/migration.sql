-- Hồ sơ nhân viên và vị trí làm việc (26/12/2026). Chỉ tạo bảng mới, không đổi bảng cũ.
-- Nhân viên là tài khoản có chi nhánh; employees chỉ có dòng khi hồ sơ đã được lưu.
-- Có sẵn 6 vị trí thường dùng, sửa được trên trang Nhân viên.

-- CreateTable
CREATE TABLE `positions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(80) NOT NULL,
    `is_active` BOOLEAN NOT NULL DEFAULT true,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `positions_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `employees` (
    `user_id` INTEGER NOT NULL,
    `employment_type` ENUM('FULL_TIME', 'PART_TIME') NOT NULL DEFAULT 'PART_TIME',
    `status` ENUM('WORKING', 'PAUSED', 'RESIGNED') NOT NULL DEFAULT 'WORKING',
    `hired_on` CHAR(10) NULL,
    `contract_ends_on` CHAR(10) NULL,
    `emergency_contact` VARCHAR(190) NULL,
    `note` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`user_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `employee_positions` (
    `user_id` INTEGER NOT NULL,
    `position_id` INTEGER NOT NULL,

    PRIMARY KEY (`user_id`, `position_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `employees` ADD CONSTRAINT `employees_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employee_positions` ADD CONSTRAINT `employee_positions_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `employee_positions` ADD CONSTRAINT `employee_positions_position_id_fkey` FOREIGN KEY (`position_id`) REFERENCES `positions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Vị trí có sẵn
INSERT INTO `positions` (`name`) VALUES
  ('Phục vụ'), ('Thu ngân'), ('Bếp'), ('Đóng gói'), ('Kho'), ('Quản lý ca');
