-- Giao hàng (27/12/2026): mỗi lần giao là một dòng, giữ tiền thu hộ và lần nộp tiền. Chỉ tạo bảng mới, không đổi dữ liệu cũ.
-- active_order_id là duy nhất nên một đơn chỉ có một người đang giao.

-- CreateTable
CREATE TABLE `deliveries` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `order_id` INTEGER NOT NULL,
    `active_order_id` INTEGER NULL,
    `shipper_id` INTEGER NOT NULL,
    `assigned_by_id` INTEGER NOT NULL,
    `attempt` INTEGER NOT NULL,
    `status` ENUM('ASSIGNED', 'PICKED_UP', 'DELIVERED', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'ASSIGNED',
    `cod_amount` INTEGER NOT NULL DEFAULT 0,
    `settlement_id` INTEGER NULL,
    `fail_reason` VARCHAR(255) NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `picked_up_at` DATETIME(3) NULL,
    `finished_at` DATETIME(3) NULL,

    UNIQUE INDEX `deliveries_active_order_id_key`(`active_order_id`),
    INDEX `deliveries_order_id_idx`(`order_id`),
    INDEX `deliveries_shipper_id_status_idx`(`shipper_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `deliveries` ADD CONSTRAINT `deliveries_order_id_fkey` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deliveries` ADD CONSTRAINT `deliveries_shipper_id_fkey` FOREIGN KEY (`shipper_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deliveries` ADD CONSTRAINT `deliveries_assigned_by_id_fkey` FOREIGN KEY (`assigned_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `deliveries` ADD CONSTRAINT `deliveries_settlement_id_fkey` FOREIGN KEY (`settlement_id`) REFERENCES `cash_movements`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
