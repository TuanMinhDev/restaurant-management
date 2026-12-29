-- Phiếu kho (27/12/2026): nhập, xuất, chuyển kho và kiểm kê. Chỉ tạo bảng mới, không đổi bảng cũ.
-- Phiếu chỉ đổi tồn sau khi được duyệt.

-- CreateTable
CREATE TABLE `stock_receipts` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(20) NOT NULL,
    `warehouse_id` INTEGER NOT NULL,
    `supplier_id` INTEGER NULL,
    `purchase_order_id` INTEGER NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `document_no` VARCHAR(60) NULL,
    `extra_cost` INTEGER NOT NULL DEFAULT 0,
    `total` INTEGER NOT NULL,
    `note` VARCHAR(255) NULL,
    `created_by_id` INTEGER NOT NULL,
    `reviewed_by_id` INTEGER NULL,
    `review_note` VARCHAR(255) NULL,
    `reviewed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `stock_receipts_code_key`(`code`),
    INDEX `stock_receipts_warehouse_id_status_idx`(`warehouse_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_receipt_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `receipt_id` INTEGER NOT NULL,
    `item_id` INTEGER NOT NULL,
    `unit_name` VARCHAR(20) NOT NULL,
    `factor` DECIMAL(14, 3) NOT NULL,
    `received_quantity` DECIMAL(14, 3) NOT NULL,
    `accepted_quantity` DECIMAL(14, 3) NOT NULL,
    `unit_price` INTEGER NOT NULL,
    `lot_code` VARCHAR(40) NULL,
    `expires_on` CHAR(10) NULL,
    `note` VARCHAR(255) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_issues` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(20) NOT NULL,
    `warehouse_id` INTEGER NOT NULL,
    `kind` ENUM('INTERNAL', 'DAMAGED', 'EXPIRED', 'SUPPLIER_RETURN') NOT NULL,
    `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `supplier_id` INTEGER NULL,
    `recipient` VARCHAR(120) NULL,
    `reason` VARCHAR(255) NOT NULL,
    `created_by_id` INTEGER NOT NULL,
    `reviewed_by_id` INTEGER NULL,
    `review_note` VARCHAR(255) NULL,
    `reviewed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `stock_issues_code_key`(`code`),
    INDEX `stock_issues_warehouse_id_status_idx`(`warehouse_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_issue_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `issue_id` INTEGER NOT NULL,
    `item_id` INTEGER NOT NULL,
    `lot_id` INTEGER NULL,
    `quantity` DECIMAL(14, 3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_transfers` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(20) NOT NULL,
    `from_warehouse_id` INTEGER NOT NULL,
    `to_warehouse_id` INTEGER NOT NULL,
    `status` ENUM('REQUESTED', 'IN_TRANSIT', 'RECEIVED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
    `reason` VARCHAR(255) NOT NULL,
    `close_note` VARCHAR(255) NULL,
    `requested_by_id` INTEGER NOT NULL,
    `shipped_by_id` INTEGER NULL,
    `received_by_id` INTEGER NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `shipped_at` DATETIME(3) NULL,
    `received_at` DATETIME(3) NULL,

    UNIQUE INDEX `stock_transfers_code_key`(`code`),
    INDEX `stock_transfers_from_warehouse_id_status_idx`(`from_warehouse_id`, `status`),
    INDEX `stock_transfers_to_warehouse_id_status_idx`(`to_warehouse_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_transfer_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `transfer_id` INTEGER NOT NULL,
    `item_id` INTEGER NOT NULL,
    `requested_quantity` DECIMAL(14, 3) NOT NULL,
    `shipped_quantity` DECIMAL(14, 3) NULL,
    `received_quantity` DECIMAL(14, 3) NULL,
    `unit_cost` DECIMAL(14, 4) NOT NULL DEFAULT 0,
    `lots` JSON NULL,

    UNIQUE INDEX `stock_transfer_items_transfer_id_item_id_key`(`transfer_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stocktakes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(20) NOT NULL,
    `warehouse_id` INTEGER NOT NULL,
    `category_id` INTEGER NULL,
    `status` ENUM('COUNTING', 'SUBMITTED', 'APPROVED', 'CANCELLED') NOT NULL DEFAULT 'COUNTING',
    `assignee_id` INTEGER NOT NULL,
    `created_by_id` INTEGER NOT NULL,
    `reviewed_by_id` INTEGER NULL,
    `note` VARCHAR(255) NULL,
    `review_note` VARCHAR(255) NULL,
    `submitted_at` DATETIME(3) NULL,
    `reviewed_at` DATETIME(3) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `stocktakes_code_key`(`code`),
    INDEX `stocktakes_warehouse_id_status_idx`(`warehouse_id`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stocktake_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `stocktake_id` INTEGER NOT NULL,
    `item_id` INTEGER NOT NULL,
    `system_quantity` DECIMAL(14, 3) NULL,
    `counted_quantity` DECIMAL(14, 3) NULL,
    `unit_cost` DECIMAL(14, 4) NOT NULL DEFAULT 0,
    `reason` VARCHAR(255) NULL,

    UNIQUE INDEX `stocktake_items_stocktake_id_item_id_key`(`stocktake_id`, `item_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `stock_receipts` ADD CONSTRAINT `stock_receipts_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_receipts` ADD CONSTRAINT `stock_receipts_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_receipts` ADD CONSTRAINT `stock_receipts_purchase_order_id_fkey` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_receipts` ADD CONSTRAINT `stock_receipts_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_receipts` ADD CONSTRAINT `stock_receipts_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_receipt_items` ADD CONSTRAINT `stock_receipt_items_receipt_id_fkey` FOREIGN KEY (`receipt_id`) REFERENCES `stock_receipts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_receipt_items` ADD CONSTRAINT `stock_receipt_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_issues` ADD CONSTRAINT `stock_issues_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_issues` ADD CONSTRAINT `stock_issues_supplier_id_fkey` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_issues` ADD CONSTRAINT `stock_issues_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_issues` ADD CONSTRAINT `stock_issues_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_issue_items` ADD CONSTRAINT `stock_issue_items_issue_id_fkey` FOREIGN KEY (`issue_id`) REFERENCES `stock_issues`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_issue_items` ADD CONSTRAINT `stock_issue_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transfers` ADD CONSTRAINT `stock_transfers_from_warehouse_id_fkey` FOREIGN KEY (`from_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transfers` ADD CONSTRAINT `stock_transfers_to_warehouse_id_fkey` FOREIGN KEY (`to_warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transfers` ADD CONSTRAINT `stock_transfers_requested_by_id_fkey` FOREIGN KEY (`requested_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transfers` ADD CONSTRAINT `stock_transfers_shipped_by_id_fkey` FOREIGN KEY (`shipped_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transfers` ADD CONSTRAINT `stock_transfers_received_by_id_fkey` FOREIGN KEY (`received_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transfer_items` ADD CONSTRAINT `stock_transfer_items_transfer_id_fkey` FOREIGN KEY (`transfer_id`) REFERENCES `stock_transfers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_transfer_items` ADD CONSTRAINT `stock_transfer_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stocktakes` ADD CONSTRAINT `stocktakes_warehouse_id_fkey` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stocktakes` ADD CONSTRAINT `stocktakes_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `inventory_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stocktakes` ADD CONSTRAINT `stocktakes_assignee_id_fkey` FOREIGN KEY (`assignee_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stocktakes` ADD CONSTRAINT `stocktakes_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stocktakes` ADD CONSTRAINT `stocktakes_reviewed_by_id_fkey` FOREIGN KEY (`reviewed_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stocktake_items` ADD CONSTRAINT `stocktake_items_stocktake_id_fkey` FOREIGN KEY (`stocktake_id`) REFERENCES `stocktakes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stocktake_items` ADD CONSTRAINT `stocktake_items_item_id_fkey` FOREIGN KEY (`item_id`) REFERENCES `inventory_items`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
