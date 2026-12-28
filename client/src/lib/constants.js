export const TASK_STATUS = {
  TODO: 'TODO',
  IN_PROGRESS: 'IN_PROGRESS',
  PENDING_REVIEW: 'PENDING_REVIEW',
  DONE: 'DONE',
  CANCELLED: 'CANCELLED',
}

export const TASK_STATUS_LABELS = {
  TODO: 'Cần làm',
  IN_PROGRESS: 'Đang thi công',
  PENDING_REVIEW: 'Chờ duyệt',
  DONE: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
}

export const PROJECT_STATUS = {
  PLANNING: 'PLANNING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
}

export const PROJECT_STATUS_LABELS = {
  PLANNING: 'Chuẩn bị',
  IN_PROGRESS: 'Đang tiến hành',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
}

export const USER_ROLE = {
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  STAFF: 'STAFF',
  BOD: 'BOD',
}

export const USER_ROLE_LABELS = {
  ADMIN: 'Quản trị hệ thống',
  MANAGER: 'Quản lý',
  STAFF: 'Nhân viên',
  BOD: 'Ban giám đốc',
}

export const DEPARTMENT = {
  DESIGN: 'DESIGN',
  TECHNICAL: 'TECHNICAL',
  CONSTRUCTION: 'CONSTRUCTION',
}

export const DEPARTMENT_LABELS = {
  DESIGN: 'Thiết kế',
  TECHNICAL: 'Kỹ thuật',
  CONSTRUCTION: 'Thi công',
}

export const BRANCH = {
  NORTH: 'NORTH',
  CENTRAL: 'CENTRAL',
  SOUTH: 'SOUTH',
}

export const BRANCH_LABELS = {
  NORTH: 'Miền Bắc',
  CENTRAL: 'Miền Trung',
  SOUTH: 'Miền Nam',
}

export const PROJECT_ROLE = {
  LEAD: 'LEAD',
  DEPUTY: 'DEPUTY',
  SUPERVISOR: 'SUPERVISOR',
  DESIGNER: 'DESIGNER',
  WORKER: 'WORKER',
}

export const PROJECT_ROLE_LABELS = {
  LEAD: 'Trưởng dự án',
  DEPUTY: 'Phó dự án',
  SUPERVISOR: 'Giám sát',
  DESIGNER: 'Thiết kế',
  WORKER: 'Thợ thi công',
}

export const PROJECT_TYPE = {
  RESIDENTIAL: 'RESIDENTIAL',
  COMMERCIAL: 'COMMERCIAL',
  OFFICE: 'OFFICE',
  OTHER: 'OTHER',
}

export const PROJECT_TYPE_LABELS = {
  RESIDENTIAL: 'Nhà ở',
  COMMERCIAL: 'Thương mại',
  OFFICE: 'Văn phòng',
  OTHER: 'Khác',
}

export const PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
}

export const PRIORITY_LABELS = {
  LOW: 'Thấp',
  MEDIUM: 'Trung bình',
  HIGH: 'Cao',
  URGENT: 'Khẩn cấp',
}

export const PRIORITY_WEIGHT = {
  [PRIORITY.URGENT]: 2.0,
  [PRIORITY.HIGH]: 1.5,
  [PRIORITY.MEDIUM]: 1.0,
  [PRIORITY.LOW]: 0.7,
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
export const ACCEPTED_FILE_TYPES = ['image/jpeg', 'image/png', 'application/pdf']

// Activity Log Labels
export const ACTIVITY_ACTION_LABELS = {
  CREATE: 'Tạo mới',
  UPDATE: 'Cập nhật',
  DELETE: 'Xóa',
  STATUS_CHANGE: 'Đổi trạng thái',
  UPLOAD: 'Tải lên minh chứng',
  REVIEW: 'Nghiệm thu',
  COMMENT: 'Bình luận',
  SUBMIT: 'Gửi duyệt',
  APPROVE: 'Duyệt',
  REJECT: 'Từ chối',
  CANCEL: 'Hủy',
  SIGN: 'Ký',
  VALUE_CHANGE: 'Cập nhật giá trị',
  REQUEST_CHANGES: 'Yêu cầu sửa',
  UPLOAD_VERSION: 'Tải phiên bản mới cho',
  UPDATE_COST: 'Điều chỉnh chi phí',
  RECEIVE: 'Ghi nhận hàng về',
  UPDATE_RECEIPT: 'Sửa số đã nhận',
  CLOSE: 'Chốt nhận hàng',
  OPEN_WARRANTY: 'Xác nhận',
  ASSIGN: 'Giao xử lý',
  RESOLVE: 'Xử lý xong',
  RETURN_TO_QUEUE: 'Trả về hàng chờ',
  // Chỉ có trong dữ liệu mẫu cũ.
  UPDATE_STATUS: 'Cập nhật trạng thái',
}

export const ENTITY_TYPE_LABELS = {
  PROJECT: 'Dự án',
  TASK: 'Công việc',
  USER: 'Tài khoản',
  REVIEW: 'Nghiệm thu',
  EVIDENCE: 'Bằng chứng',
  COMMENT: 'Bình luận',
  CUSTOMER: 'Khách hàng',
  CONTRACT: 'Hợp đồng',
  BOQ_ITEM: 'Hạng mục dự toán',
  CHANGE_ORDER: 'Phiếu phát sinh',
  DESIGN: 'Bản thiết kế',
  ACCEPTANCE: 'Phiếu nghiệm thu',
  PAYMENT_PLAN: 'Lịch thanh toán',
  PAYMENT: 'Khoản thu',
  MATERIAL_REQUEST: 'Đề xuất vật tư',
  WARRANTY_REQUEST: 'Yêu cầu bảo hành',
  WARRANTY_HANDOVER: 'Mốc bàn giao',
}

// Loại trạng thái của StatusLabel (DESIGN.md mục 6.4), khai báo trong components/ui/status-kinds.js.
export const TASK_STATUS_KINDS = {
  TODO: 'todo',
  IN_PROGRESS: 'progress',
  PENDING_REVIEW: 'waiting',
  DONE: 'done',
  CANCELLED: 'cancelled',
}

export const PROJECT_STATUS_KINDS = {
  PLANNING: 'todo',
  IN_PROGRESS: 'progress',
  COMPLETED: 'done',
  CANCELLED: 'cancelled',
}

export const CONTRACT_STATUS_LABELS = {
  DRAFT: 'Nháp',
  SIGNED: 'Đã ký',
}

export const CONTRACT_STATUS_KINDS = {
  DRAFT: 'draft',
  SIGNED: 'done',
}

export const CHANGE_ORDER_STATUS_LABELS = {
  DRAFT: 'Nháp',
  PENDING_CUSTOMER: 'Chờ khách duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã hủy',
}

export const CHANGE_ORDER_STATUS_KINDS = {
  DRAFT: 'draft',
  PENDING_CUSTOMER: 'waiting',
  APPROVED: 'done',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
}

export const DESIGN_VERSION_STATUS_LABELS = {
  PENDING_CUSTOMER: 'Chờ khách duyệt',
  APPROVED: 'Khách đã duyệt',
  CHANGES_REQUESTED: 'Khách yêu cầu sửa',
  SUPERSEDED: 'Đã có bản mới',
}

export const DESIGN_VERSION_STATUS_KINDS = {
  PENDING_CUSTOMER: 'waiting',
  APPROVED: 'done',
  CHANGES_REQUESTED: 'redo',
  SUPERSEDED: 'superseded',
}

export const ACCEPTANCE_STATUS = {
  DRAFT: { label: 'Nháp', kind: 'draft' },
  PENDING_CUSTOMER: { label: 'Chờ khách xác nhận', kind: 'waiting', action: 'gửi phiếu' },
  CHANGES_REQUESTED: { label: 'Cần xử lý lại', kind: 'redo', action: 'yêu cầu xử lý lại' },
  CONFIRMED: { label: 'Đã nghiệm thu', kind: 'done', action: 'xác nhận nghiệm thu' },
};

export const PAYMENT_STATUS = {
  NOT_DUE: { label: 'Chưa đến hạn', kind: 'todo' },
  DUE: { label: 'Đến hạn', kind: 'due' },
  PARTIAL: { label: 'Thu một phần', kind: 'partial' },
  PAID: { label: 'Đã thu đủ', kind: 'done' },
};

export const PAYMENT_REVISION_STATUS = {
  PENDING_CUSTOMER: { label: 'Chờ khách duyệt', portalLabel: 'Chờ bạn duyệt', kind: 'waiting' },
  REJECTED: { label: 'Khách từ chối', portalLabel: 'Đã từ chối', kind: 'rejected' },
};

export const PAYMENT_DUE_TYPE = {
  DATE: 'Theo ngày',
  ACCEPTANCE: 'Sau nghiệm thu',
  WARRANTY_END: 'Hết hạn bảo hành',
};

export const MATERIAL_REQUEST_STATUS = {
  PENDING: { label: 'Chờ duyệt', kind: 'waiting' },
  APPROVED: { label: 'Đã duyệt, chờ hàng', kind: 'progress' },
  RECEIVED: { label: 'Đã nhận hàng', kind: 'done' },
  REJECTED: { label: 'Từ chối', kind: 'rejected' },
  CANCELLED: { label: 'Đã hủy', kind: 'cancelled' },
};

export const WARRANTY_STATUS = {
  PENDING: { label: 'Chờ tiếp nhận', kind: 'waiting' },
  IN_PROGRESS: { label: 'Đang xử lý', kind: 'progress' },
  RESOLVED: { label: 'Đã xử lý', kind: 'done' },
  REJECTED: { label: 'Từ chối', kind: 'rejected' },
};
