-- 020: đợt thanh toán chỉ đến hạn theo ngày, không còn theo phiếu nghiệm thu.
BEGIN;

-- Đề nghị đang chờ khách có đợt không ngày thì không áp dụng được nữa: rút để quản lý gửi lại.
UPDATE payment_plan_revisions
SET status = 'CANCELLED', decided_by = created_by, decided_at = NOW(),
    decision_note = 'Lịch chuyển sang đến hạn theo ngày', updated_at = NOW()
WHERE status = 'PENDING_CUSTOMER' AND milestones @> '[{"dueType": "ACCEPTANCE"}]';

ALTER TABLE payment_milestones DROP CONSTRAINT payment_milestones_check;
ALTER TABLE payment_milestones DROP CONSTRAINT payment_milestones_check1;
ALTER TABLE payment_milestones DROP CONSTRAINT payment_milestones_due_type_check;

-- Đợt đã đến hạn giữ ngày khách xác nhận nghiệm thu. Đợt chưa đến hạn lấy ngày kết thúc dự án,
-- hoặc 30 ngày nữa nếu ngày đó đã qua. Ngày không sớm hơn ngày ký và đợt trước.
WITH dated AS (
  SELECT m.id, MAX(GREATEST(c.signed_date, COALESCE(
           m.due_date,
           (COALESCE(a.confirmed_at, h.confirmed_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
           CASE WHEN p.end_date > CURRENT_DATE THEN p.end_date ELSE CURRENT_DATE + 30 END
         ))) OVER (PARTITION BY m.contract_id, m.deleted_at ORDER BY m.position) AS due_date
  FROM payment_milestones m
  JOIN contracts c ON c.id = m.contract_id
  JOIN projects p ON p.id = c.project_id
  LEFT JOIN acceptances a ON a.id = m.acceptance_id AND a.deleted_at IS NULL
  LEFT JOIN acceptances h ON h.contract_id = m.contract_id AND h.is_handover AND h.deleted_at IS NULL
)
UPDATE payment_milestones m SET due_type = 'DATE', due_date = d.due_date
FROM dated d WHERE d.id = m.id AND m.due_type = 'ACCEPTANCE';

ALTER TABLE payment_milestones DROP COLUMN acceptance_id;
ALTER TABLE payment_milestones ALTER COLUMN due_date SET NOT NULL;
ALTER TABLE payment_milestones ADD CONSTRAINT payment_milestones_due_type_check
  CHECK (due_type IN ('DATE', 'WARRANTY_END'));
ALTER TABLE payment_milestones ADD CONSTRAINT payment_milestones_settlement_check
  CHECK (NOT is_settlement OR due_type = 'DATE');

COMMIT;
