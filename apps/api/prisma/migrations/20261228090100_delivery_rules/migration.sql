-- Luật giao hàng theo chi nhánh (28/12/2026): giá trị đơn tối thiểu và mức được miễn phí giao.
-- Mặc định không giới hạn và không miễn phí nên chi nhánh cũ giữ nguyên cách tính.

-- AlterTable
ALTER TABLE `branches` ADD COLUMN `min_delivery_subtotal` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `free_delivery_subtotal` INTEGER NULL;
