-- Hồ sơ riêng tư của khách (giới tính, ngày sinh), quà sinh nhật và thẻ tích cốc.
-- AN TOÀN: chỉ thêm cột và bảng mới; danh mục tên bắt đầu bằng "Bánh" được đánh dấu không phải đồ uống.

-- AlterTable
ALTER TABLE `categories` ADD COLUMN `is_drink` BOOLEAN NOT NULL DEFAULT true;

UPDATE `categories` SET `is_drink` = false WHERE `name` LIKE 'Bánh%';

-- AlterTable
ALTER TABLE `customer_profiles` ADD COLUMN `birthday` CHAR(10) NULL,
    ADD COLUMN `birthday_gift_year` INTEGER NULL,
    ADD COLUMN `gender` ENUM('MALE', 'FEMALE', 'OTHER') NULL,
    ADD COLUMN `stamps` INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `stamp_entries` (
    `order_id` INTEGER NOT NULL,
    `user_id` INTEGER NOT NULL,
    `stamps` INTEGER NOT NULL,
    `revoked_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stamp_entries_user_id_idx`(`user_id`),
    PRIMARY KEY (`order_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `stamp_entries` ADD CONSTRAINT `stamp_entries_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stamp_entries` ADD CONSTRAINT `stamp_entries_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
