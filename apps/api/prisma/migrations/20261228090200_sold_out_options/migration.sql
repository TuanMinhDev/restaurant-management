-- Báo hết topping, size theo chi nhánh (28/12/2026). Lưu theo tên lựa chọn nên tắt một lần là áp dụng cho mọi món có lựa chọn đó.
-- Có dòng trong bảng nghĩa là đang hết.

-- CreateTable
CREATE TABLE `branch_sold_out_options` (
    `branch_id` INTEGER NOT NULL,
    `option_name` VARCHAR(80) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`branch_id`, `option_name`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `branch_sold_out_options` ADD CONSTRAINT `branch_sold_out_options_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branches`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
