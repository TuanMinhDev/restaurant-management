-- Số gọi khách (28/12/2026): mỗi chi nhánh đếm lại từ 1 mỗi ngày. Thêm cờ mang đi cho đơn tại quầy.
-- Đơn cũ không có số và được coi là uống tại quán, đơn đến lấy và giao hàng luôn là mang đi.

-- AlterTable
ALTER TABLE `orders` ADD COLUMN `queue_number` INTEGER NULL,
    ADD COLUMN `is_takeaway` BOOLEAN NOT NULL DEFAULT false;

UPDATE `orders` SET `is_takeaway` = true WHERE `type` IN ('PICKUP', 'DELIVERY');

-- CreateTable
CREATE TABLE `branch_queues` (
    `branch_id` INTEGER NOT NULL,
    `service_date` CHAR(10) NOT NULL,
    `last_number` INTEGER NOT NULL,

    PRIMARY KEY (`branch_id`, `service_date`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `branch_queues` ADD CONSTRAINT `branch_queues_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
