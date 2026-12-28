-- 019: nhận vật tư tại công trình và hủy đề xuất.
-- Phiếu đã duyệt nhận được nhiều lần; nhận đủ hoặc quản lý chốt phiếu thì chuyển sang RECEIVED.
BEGIN;

ALTER TABLE material_requests
  ADD COLUMN received_quantity DECIMAL(12,2) NOT NULL DEFAULT 0;

ALTER TABLE material_requests DROP CONSTRAINT material_requests_status_check;
ALTER TABLE material_requests DROP CONSTRAINT material_requests_check;
ALTER TABLE material_requests ADD CONSTRAINT material_requests_status_check
  CHECK (status IN ('PENDING', 'APPROVED', 'RECEIVED', 'REJECTED', 'CANCELLED'));
ALTER TABLE material_requests ADD CONSTRAINT material_requests_amount_check
  CHECK ((status IN ('APPROVED', 'RECEIVED') AND amount IS NOT NULL AND amount >= 0)
      OR (status NOT IN ('APPROVED', 'RECEIVED') AND amount IS NULL));
ALTER TABLE material_requests ADD CONSTRAINT material_requests_received_check
  CHECK (received_quantity BETWEEN 0 AND quantity
     AND (received_quantity = 0 OR status IN ('APPROVED', 'RECEIVED'))
     AND (received_quantity > 0 OR status <> 'RECEIVED'));

CREATE OR REPLACE VIEW project_material_costs WITH (security_invoker = true) AS
SELECT project_id, SUM(amount) AS actual_cost
FROM material_requests
WHERE status IN ('APPROVED', 'RECEIVED') AND deleted_at IS NULL
GROUP BY project_id;

ALTER TABLE notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check CHECK (type IN (
  'TASK_ASSIGNED', 'TASK_STATUS_CHANGED', 'EVIDENCE_UPLOADED', 'REVIEW_SUBMITTED', 'COMMENT_ADDED',
  'CHANGE_ORDER_SUBMITTED', 'CHANGE_ORDER_DECIDED', 'DESIGN_SUBMITTED', 'DESIGN_DECIDED', 'MATERIAL_REQUEST'
));

COMMIT;
