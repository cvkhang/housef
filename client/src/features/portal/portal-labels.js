// Câu chữ cho khách (DESIGN.md mục 5.4): đời thường, không dùng thuật ngữ nội bộ như "chờ review".
export const PORTAL_TASK_STATUS = {
  TODO: { label: 'Chưa bắt đầu', kind: 'todo' },
  IN_PROGRESS: { label: 'Đang làm', kind: 'progress' },
  PENDING_REVIEW: { label: 'Đang kiểm tra', kind: 'waiting' },
  DONE: { label: 'Đã xong', kind: 'done' },
};

export const PORTAL_PROJECT_STATUS = {
  PLANNING: { label: 'Đang chuẩn bị', kind: 'todo' },
  IN_PROGRESS: { label: 'Đang thi công', kind: 'progress' },
  COMPLETED: { label: 'Đã hoàn thành', kind: 'done' },
  CANCELLED: { label: 'Đã dừng', kind: 'cancelled' },
};

export const PORTAL_CHANGE_ORDER_STATUS = {
  PENDING_CUSTOMER: { label: 'Chờ bạn duyệt', kind: 'waiting' },
  APPROVED: { label: 'Đã duyệt', kind: 'done' },
  REJECTED: { label: 'Đã từ chối', kind: 'rejected' },
};

export const PORTAL_DESIGN_STATUS = {
  PENDING_CUSTOMER: { label: 'Chờ bạn duyệt', kind: 'waiting' },
  APPROVED: { label: 'Đã duyệt', kind: 'done' },
  CHANGES_REQUESTED: { label: 'Đã yêu cầu sửa', kind: 'returned' },
  SUPERSEDED: { label: 'Đã có bản mới', kind: 'superseded' },
};

export const PORTAL_ACCEPTANCE_STATUS = {
  PENDING_CUSTOMER: { label: 'Chờ bạn xác nhận', kind: 'waiting' },
  CHANGES_REQUESTED: { label: 'Đã yêu cầu xử lý lại', kind: 'returned' },
  CONFIRMED: { label: 'Đã nghiệm thu', kind: 'done' },
};

export const PORTAL_PAYMENT_STATUS = {
  NOT_DUE: { label: 'Chưa đến hạn', kind: 'todo' },
  DUE: { label: 'Đến hạn', kind: 'due' },
  PARTIAL: { label: 'Đã trả một phần', kind: 'partial' },
  PAID: { label: 'Đã thanh toán', kind: 'done' },
};
