-- Sổ kho (27/12/2026): tồn theo kho, lô hàng và lịch sử biến động. Chỉ tạo bảng mới, không đổi bảng cũ.
-- stock_balances chỉ được đổi cùng lúc với một dòng stock_transactions; không sửa số lượng bằng tay.

-- CreateTable
CREATE TABLE `stock_balances` (
    `warehouse_id` INTEGER NOT NULL,
    `item_id` INTEGER NOT NULL,
    `quantity` DECIMAL(14, 3) NOT NULL DEFAULT 0,
    `average_cost` DECIMAL(14, 4) NOT NULL DEFAULT 0,
    `min_quantity` DECIMAL(14, 3) NOT NULL DEFAULT 0,
    `max_quantity` DECIMAL(14, 3) NOT NULL DEFAULT 0,
    `location` VARCHAR(80) NULL,
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`warehouse_id`, `item_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_lots` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `warehouse_id` INTEGER NOT NULL,
    `item_id` INTEGER NOT NULL,
    `code` VARCHAR(40) NULL,
    `expires_on` CHAR(10) NULL,
    `quantity` DECIMAL(14, 3) NOT NULL,
    `received_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stock_lots_warehouse_id_item_id_idx`(`warehouse_id`, `item_id`),
    INDEX `stock_lots_expires_on_idx`(`expires_on`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_transactions` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `warehouse_id` INTEGER NOT NULL,
    `item_id` INTEGER NOT NULL,
    `movement` ENUM('RECEIPT', 'SALE', 'REMAKE', 'INTERNAL', 'DAMAGED', 'EXPIRED', 'SUPPLIER_RETURN', 'TRANSFER_OUT', 'TRANSFER_IN', 'STOCKTAKE') NOT NULL,
    `quantity` DECIMAL(14, 3) NOT NULL,
    `unit_cost` DECIMAL(14, 4) NOT NULL,
    `value` INTEGER NOT NULL,
    `balance_after` DECIMAL(14, 3) NOT NULL,
    `reference` VARCHAR(40) NOT NULL,
    `note` VARCHAR(255) NULL,
    `actor_id` INTEGER NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stock_transactions_warehouse_id_item_id_id_idx`(`warehouse_id`, `item_id`, `id`),
    INDEX `stock_transactions_warehouse_id_created_at_idx`(`warehouse_id`, `created_at`),
    INDEX `stock_transactions_movement_created_at_idx`(`movement`, `created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `stock_balances` ADD CONSTRAINT `stock_balances_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_balances` ADD CONSTRAINT `stock_balances_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_lots` ADD CONSTRAINT `stock_lots_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_lots` ADD CONSTRAINT `stock_lots_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transactions` ADD CONSTRAINT `stock_transactions_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transactions` ADD CONSTRAINT `stock_transactions_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transactions` ADD CONSTRAINT `stock_transactions_actor_id_fkey` FOREIGN KEY (`actor_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
