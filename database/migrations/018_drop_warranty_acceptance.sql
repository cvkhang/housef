-- 018: bảo hành mở theo phiếu nghiệm thu bàn giao đã xác nhận, không cần cột chọn mốc riêng.
-- Chạy sau khi server đã lên bản không còn đọc cột này.
BEGIN;

ALTER TABLE projects DROP COLUMN warranty_acceptance_id;

COMMIT;
