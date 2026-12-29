-- Thông báo mở thẳng tới trang cần xử lý (26/12/2026): thêm notifications.link.
-- NULL = thông báo cũ, vẫn mở theo đơn hàng. Chỉ thêm cột, chạy trước code mới vẫn an toàn.

-- AlterTable
ALTER TABLE `notifications` ADD COLUMN `link` VARCHAR(190) NULL;
