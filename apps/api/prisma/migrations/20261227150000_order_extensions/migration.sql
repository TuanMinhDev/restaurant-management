-- Mở rộng đơn hàng (27/12/2026): thêm loại đơn tại bàn, giảm giá, điểm đã dùng; thêm ca tiền và đối soát cho thanh toán; thêm chỉ số KPI điểm đánh giá.
-- Cột mới đều có mặc định hoặc cho phép trống nên đơn cũ giữ nguyên giá trị.

-- AlterTable
ALTER TABLE `kpi_criteria` MODIFY `metric` ENUM('ORDERS_HANDLED', 'ITEMS_COOKED', 'AVERAGE_COOK_MINUTES', 'REMAKE_RATE', 'ATTENDANCE_RATE', 'ON_TIME_RATE', 'WORKED_HOURS', 'CHECKLIST_DONE', 'STOCKTAKE_ACCURACY', 'BRANCH_REVENUE', 'CUSTOMER_RATING', 'MANUAL_SCORE') NOT NULL;

-- AlterTable
ALTER TABLE `kpi_review_items` MODIFY `metric` ENUM('ORDERS_HANDLED', 'ITEMS_COOKED', 'AVERAGE_COOK_MINUTES', 'REMAKE_RATE', 'ATTENDANCE_RATE', 'ON_TIME_RATE', 'WORKED_HOURS', 'CHECKLIST_DONE', 'STOCKTAKE_ACCURACY', 'BRANCH_REVENUE', 'CUSTOMER_RATING', 'MANUAL_SCORE') NOT NULL;

-- AlterTable
ALTER TABLE `orders` ADD COLUMN `dining_session_id` INTEGER NULL,
    ADD COLUMN `discount_amount` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `points_used` INTEGER NOT NULL DEFAULT 0,
    MODIFY `type` ENUM('PICKUP', 'DELIVERY', 'COUNTER', 'DINE_IN') NOT NULL;

-- AlterTable
ALTER TABLE `payments` ADD COLUMN `cash_session_id` INTEGER NULL,
    ADD COLUMN `reconciled_at` DATETIME(3) NULL,
    ADD COLUMN `reconciled_by_id` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_reconciled_by_id_fkey` FOREIGN KEY (`reconciled_by_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
