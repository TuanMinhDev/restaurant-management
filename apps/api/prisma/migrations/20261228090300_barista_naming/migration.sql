-- Chuyển sang mô hình cửa hàng nước (28/12/2026): đổi tên vị trí và vai trò Bếp thành Pha chế.
-- Chỉ đổi khi tên vẫn là tên mặc định, mã vai trò và quyền giữ nguyên.

UPDATE `positions` SET `name` = 'Pha chế' WHERE `name` = 'Bếp';
UPDATE `roles` SET `name` = 'Pha chế', `description` = 'Nhận đơn và pha chế' WHERE `code` = 'KITCHEN' AND `name` = 'Bếp';
