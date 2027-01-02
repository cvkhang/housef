import { STATUS_KINDS } from '../../../components/ui/status-kinds';
import { ACTIVITY_ACTION_LABELS, ENTITY_TYPE_LABELS, PROJECT_STATUS_KINDS, PROJECT_STATUS_LABELS, TASK_STATUS_KINDS, TASK_STATUS_LABELS } from '../../../lib/constants';
import { formatMoney } from '../../../lib/format';

const quoted = (text) => <span className="font-medium text-text">“{text}”</span>;

const STATUS_TEXT = {
  TASK: { labels: TASK_STATUS_LABELS, kinds: TASK_STATUS_KINDS },
  PROJECT: { labels: PROJECT_STATUS_LABELS, kinds: PROJECT_STATUS_KINDS },
};

const statusText = (status, entityType) => {
  const { labels, kinds } = STATUS_TEXT[entityType] ?? {};
  return <span className={`font-medium ${STATUS_KINDS[kinds?.[status]]?.color ?? 'text-text'}`}>{labels?.[status] ?? status}</span>;
};

export function buildActivitySentence(activity) {
  if (!activity) return '';

  const entityLabel = ENTITY_TYPE_LABELS[activity.entityType]?.toLowerCase() || activity.entityType?.toLowerCase();
  const name = activity.details?.name || activity.details?.title || activity.details?.project_name || activity.details?.task_name || activity.details?.code;

  const from = activity.details?.from || activity.details?.tu;
  const to = activity.details?.to || activity.details?.sang;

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
          đã đổi trạng thái {entityLabel} từ {statusText(from, activity.entityType)} sang {statusText(to, activity.entityType)}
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
