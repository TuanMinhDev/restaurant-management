ALTER TABLE `sessions`
    ADD COLUMN `access_expires_at` DATETIME(3) NULL,
    ADD COLUMN `refresh_token_hash` CHAR(64) NULL,
    ADD COLUMN `previous_refresh_hash` CHAR(64) NULL,
    ADD COLUMN `refreshed_at` DATETIME(3) NULL;

CREATE UNIQUE INDEX `sessions_refresh_token_hash_key` ON `sessions`(`refresh_token_hash`);

CREATE INDEX `sessions_previous_refresh_hash_idx` ON `sessions`(`previous_refresh_hash`);
