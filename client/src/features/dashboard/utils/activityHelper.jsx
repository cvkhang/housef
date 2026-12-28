import { ACTIVITY_ACTION_LABELS, ENTITY_TYPE_LABELS, PROJECT_STATUS_LABELS, TASK_STATUS_LABELS } from '../../../lib/constants';
import { formatMoney } from '../../../lib/format';

const quoted = (text) => <span className="font-medium text-text">“{text}”</span>;

export function buildActivitySentence(activity) {
  if (!activity) return '';

  const entityLabel = ENTITY_TYPE_LABELS[activity.entityType]?.toLowerCase() || activity.entityType?.toLowerCase();
  const name = activity.details?.name || activity.details?.title || activity.details?.project_name || activity.details?.task_name || activity.details?.code;

  const formatStatus = (status, type) => {
    if (type === 'TASK') return TASK_STATUS_LABELS[status] || status;
    if (type === 'PROJECT') return PROJECT_STATUS_LABELS[status] || status;
    return status;
  };

  const from = formatStatus(activity.details?.from || activity.details?.tu, activity.entityType);
  const to = formatStatus(activity.details?.to || activity.details?.sang, activity.entityType);

  switch (activity.action) {
    case 'CREATE':
      return name ? <>đã tạo {entityLabel} {quoted(name)}</> : <>đã tạo {entityLabel} mới</>;

    case 'UPDATE':
      if (activity.entityType === 'PAYMENT_PLAN' && activity.details?.reason) {
        return <>đã điều chỉnh {entityLabel} #{activity.entityId}, lý do {quoted(activity.details.reason)}</>;
      }
      return name ? <>đã cập nhật {entityLabel} {quoted(name)}</> : <>đã cập nhật {entityLabel} #{activity.entityId}</>;

    case 'DELETE':
      return name ? <>đã xóa {entityLabel} {quoted(name)}</> : <>đã xóa {entityLabel} #{activity.entityId}</>;

    case 'CANCEL':
      if (activity.entityType === 'PAYMENT') {
        return <>đã hủy {entityLabel} {formatMoney(activity.details?.amount)}, lý do {quoted(activity.details?.reason)}</>;
      }
      return <>đã hủy {entityLabel} {name ? quoted(name) : `#${activity.entityId}`}</>;

    case 'STATUS_CHANGE':
      return from && to ? (
        <>
          đã đổi trạng thái {entityLabel} từ <span className="font-medium text-text">{from}</span> sang{' '}
          <span className="font-medium text-text">{to}</span>
        </>
      ) : (
        <>đã đổi trạng thái {entityLabel}</>
      );

    case 'UPLOAD':
      return <>đã tải lên minh chứng cho {entityLabel} #{activity.entityId}</>;

    case 'REVIEW': {
      const verdict = activity.details?.verdict;
      if (verdict === 'APPROVED') return <>đã duyệt {entityLabel} {quoted(name || activity.entityId)}</>;
      if (verdict === 'REJECTED') return <>đã yêu cầu làm lại {entityLabel} {quoted(name || activity.entityId)}</>;
      return <>đã nghiệm thu {entityLabel}</>;
    }

    case 'COMMENT':
      return <>đã bình luận vào {entityLabel} {quoted(name || activity.entityId)}</>;

    default: {
      const actionLabel = (ACTIVITY_ACTION_LABELS[activity.action] || activity.action || '').toLowerCase();
      return <>đã {actionLabel} {entityLabel} {name ? quoted(name) : `#${activity.entityId}`}</>;
    }
  }
}
