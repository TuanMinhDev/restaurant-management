-- Nhắc việc tự động (27/12/2026): nhớ lời nhắc đã gửi để không gửi trùng, kể cả khi chạy nhiều máy chủ API.
-- Chỉ tạo bảng mới, chạy trước code mới vẫn an toàn.

-- CreateTable
CREATE TABLE `reminder_logs` (
    `key` VARCHAR(120) NOT NULL,
    `sent_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `reminder_logs_sent_at_idx`(`sent_at`),
    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
