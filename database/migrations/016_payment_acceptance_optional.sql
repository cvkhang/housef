BEGIN;

-- Lịch thanh toán lập lúc ký hợp đồng, khi chưa có phiếu nghiệm thu: phiếu được gắn vào đợt sau.
ALTER TABLE payment_milestones DROP CONSTRAINT payment_milestones_check;
ALTER TABLE payment_milestones ADD CONSTRAINT payment_milestones_check
  CHECK ((due_type = 'ACCEPTANCE' AND due_date IS NULL)
      OR (due_type IN ('DATE', 'WARRANTY_END') AND acceptance_id IS NULL AND due_date IS NOT NULL));

COMMIT;
