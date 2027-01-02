
import { useState } from 'react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { SkeletonText } from '../../../components/ui/Skeleton';
import StatusLabel from '../../../components/ui/StatusLabel';
import { PAYMENT_STATUS } from '../../../lib/constants';
import { formatDateVN, formatMoney } from '../../../lib/format';
import { PORTAL_PAYMENT_STATUS } from '../../portal/portal-labels';
import useSearchParamState from '../../../lib/use-search-param-state';
import { usePayments } from '../hooks/use-payments';
import PaymentPlanForm from './payment-plan-form';
import PaymentReceipts from './payment-receipts';
import PaymentRevision from './payment-revision';

const summaryFields = [
  ['currentValue', 'Giá trị hợp đồng'], ['totalPaid', 'Đã thu'], ['remaining', 'Còn phải thu'], ['dueUnpaid', 'Đến hạn chưa thu'],
];
const portalSummaryFields = [
  ['currentValue', 'Giá trị hợp đồng'], ['totalPaid', 'Đã thanh toán'], ['remaining', 'Còn lại'], ['dueUnpaid', 'Đến hạn thanh toán'],
];

// Tô màu khi số tiền khác 0: đã thu cùng màu "Đã thu đủ", đến hạn cùng màu "Đến hạn".
const SUMMARY_TONES = { totalPaid: 'text-success', dueUnpaid: 'text-warning' };

export function PaymentSummary({ summary, portal = false }) {
  return (
    <Card>
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(portal ? portalSummaryFields : summaryFields).map(([field, label]) => (
          <div key={field}>
            <dt className="text-sm text-text-secondary">{label}</dt>
            <dd className={`font-semibold tabular-nums ${Number(summary[field]) > 0 ? SUMMARY_TONES[field] ?? '' : ''}`}>{formatMoney(summary[field])}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

export default function PaymentPanel({ projectId, portal = false, canManage = false }) {
  const [editing, setEditing] = useState(false);
  const [selectedId, setSelectedId] = useSearchParamState('payment');
  const query = usePayments(projectId, portal);
  if (query.isPending) return <SkeletonText lines={5} />;
  if (query.isError) return <EmptyState title="Chưa tải được lịch thanh toán"
    action={<Button variant="secondary" onClick={() => query.refetch()}>Thử lại</Button>} />;

  const { signed, summary, milestones, canEditPlan, revision } = query.data;
  const selected = milestones.find(({ id }) => String(id) === selectedId);
  const changes = summary ? BigInt(summary.currentValue) - BigInt(summary.originalValue) : 0n;
  const canEdit = canManage && canEditPlan;
  if (!signed) return <EmptyState title="Chưa có lịch thanh toán" description={portal ? undefined : 'Cần ký hợp đồng trước'} />;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Đợt thanh toán</h2>
        {canEdit && milestones.length > 0 && <Button variant="secondary" onClick={() => setEditing(true)}>Sửa lịch thanh toán</Button>}
      </div>
      <PaymentSummary summary={summary} portal={portal} />
      {revision && <PaymentRevision projectId={projectId} revision={revision} isFirst={milestones.length === 0} portal={portal} canManage={canManage} />}
      {milestones.length === 0 ? revision?.status !== 'PENDING_CUSTOMER' && (
        <EmptyState title="Chưa có đợt thanh toán"
          action={canEdit && <Button variant="secondary" onClick={() => setEditing(true)}>Lập lịch thanh toán</Button>} />
      ) : (
        <Card padded={false}>
          <ul className="divide-y divide-border">
            {milestones.map((item) => {
              const { label, kind } = (portal ? PORTAL_PAYMENT_STATUS : PAYMENT_STATUS)[item.status];
              return (
                <li key={item.id} className="grid gap-1 px-4 py-3 sm:grid-cols-2 sm:items-center">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" className="min-w-0" title={item.title} onClick={() => setSelectedId(String(item.id))}>
                        <span className="truncate">{item.title}</span>
                      </Button>
                      {item.isSettlement && <Badge>Quyết toán</Badge>}
                    </div>
                    <p className="wrap-break-word text-sm text-text-secondary">
                      {formatDateVN(item.dueDate)}
                      {item.isSettlement && changes !== 0n && ' · Phát sinh ' + formatMoney(changes)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 tabular-nums sm:justify-end">
                    <p className="text-sm">{formatMoney(item.paidAmount)} / {formatMoney(item.amount)}</p>
                    <StatusLabel kind={kind}>{label}</StatusLabel>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {editing && canEdit && <PaymentPlanForm projectId={projectId} summary={summary} isFirst={milestones.length === 0}
        milestones={milestones.length ? milestones : revision?.milestones ?? []} onClose={() => setEditing(false)} />}
      {selected && <PaymentReceipts key={selected.id} projectId={projectId} milestone={selected} milestones={milestones} portal={portal}
        canManage={canManage} onClose={() => setSelectedId(null)} />}
    </section>
  );
}
