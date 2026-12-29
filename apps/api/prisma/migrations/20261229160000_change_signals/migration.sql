-- Chạy trên Vercel (29/12/2026): báo thay đổi và đếm số lần đăng nhập sai qua database, vì máy chủ không chạy liên tục.
-- AN TOÀN: chỉ thêm bảng mới.

CREATE TABLE `change_signals` (
  `scope` VARCHAR(40) NOT NULL,
  `version` INTEGER UNSIGNED NOT NULL,
  PRIMARY KEY (`scope`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `rate_limits` (
  `key_hash` CHAR(64) NOT NULL,
  `hits` INTEGER UNSIGNED NOT NULL,
  `reset_at` DATETIME(3) NOT NULL,
  INDEX `rate_limits_reset_at_idx`(`reset_at`),
  PRIMARY KEY (`key_hash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
