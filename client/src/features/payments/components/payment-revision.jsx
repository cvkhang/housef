import { useState } from 'react';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import StatusLabel from '../../../components/ui/StatusLabel';
import { PAYMENT_DUE_TYPE, PAYMENT_REVISION_STATUS } from '../../../lib/constants';
import { formatDateVN, formatMoney } from '../../../lib/format';
import { decideRevision } from '../api/payment-api';
import { usePaymentMutation } from '../hooks/use-payments';

const actions = {
  approve: { title: 'Duyệt lịch thanh toán mới?', confirmLabel: 'Duyệt' },
  reject: { title: 'Từ chối lịch thanh toán mới?', confirmLabel: 'Từ chối', tone: 'danger', requireReason: true,
    reasonPlaceholder: 'Ví dụ: Muốn lùi đợt 2 sang tháng 3…' },
  record: { title: 'Ghi nhận khách duyệt?', confirmLabel: 'Ghi nhận khách duyệt', requireReason: true,
    reasonLabel: 'Khách đồng ý bằng cách nào', reasonPlaceholder: 'Ví dụ: Khách nhắn Zalo đồng ý lúc 9h ngày 14/12…' },
  cancel: { title: 'Rút đề nghị điều chỉnh?', confirmLabel: 'Rút đề nghị', cancelLabel: 'Đóng', tone: 'danger' },
};

export default function PaymentRevision({ projectId, revision, portal = false, canManage = false }) {
  const [action, setAction] = useState(null);
  const decide = usePaymentMutation(projectId, (note) =>
    decideRevision(projectId, revision.id, portal, action === 'record' ? 'approve' : action, note));
  const { label, portalLabel, kind } = PAYMENT_REVISION_STATUS[revision.status];
  const isPending = revision.status === 'PENDING_CUSTOMER';

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Điều chỉnh lịch thanh toán</h3>
        <StatusLabel kind={kind}>{portal ? portalLabel : label}</StatusLabel>
      </div>
      <p className="wrap-break-word whitespace-pre-wrap">{revision.reason}</p>
      {revision.decisionNote && <p className="wrap-break-word whitespace-pre-wrap text-text-secondary">Lý do từ chối: {revision.decisionNote}</p>}
      <ol className="divide-y divide-border border-y border-border">
        {revision.milestones.map((row, index) => (
          <li key={index} className="flex justify-between gap-4 py-2">
            <div className="min-w-0">
              <p className="wrap-break-word">{row.title}</p>
              <p className="text-sm tabular-nums text-text-secondary">{row.dueDate ? formatDateVN(row.dueDate) : PAYMENT_DUE_TYPE[row.dueType]}</p>
            </div>
            <span className="shrink-0 tabular-nums">{formatMoney(row.amount)}</span>
          </li>
        ))}
      </ol>
      {isPending && portal && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={() => setAction('approve')}>Duyệt lịch mới</Button>
          <Button variant="secondary" onClick={() => setAction('reject')}>Từ chối</Button>
        </div>
      )}
      {isPending && canManage && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => setAction('record')}>Ghi nhận khách duyệt</Button>
          <Button variant="ghost" onClick={() => setAction('cancel')}>Rút đề nghị</Button>
        </div>
      )}
      {action && <ConfirmDialog open {...actions[action]} loading={decide.isPending} onClose={() => setAction(null)}
        onConfirm={(note) => decide.mutate(note, { onSettled: () => setAction(null) })} />}
    </Card>
  );
}
