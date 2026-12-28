
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import EmptyState from '../../../components/ui/EmptyState';
import { SkeletonText } from '../../../components/ui/Skeleton';
import Textarea from '../../../components/ui/Textarea';
import { decideAcceptance } from '../../acceptances/api/acceptance-api';
import { AcceptanceStatus, AcceptanceDetails, AcceptancePdfButton } from '../../acceptances/components/acceptance-details';
import { usePayments } from '../../payments/hooks/use-payments';
import { formatMoney } from '../../../lib/format';
import { useAcceptance, useAcceptanceMutation } from '../../acceptances/hooks/use-acceptances';

export default function PortalAcceptance() {
  const { projectId, acceptanceId } = useParams();
  const [dialog, setDialog] = useState(null);
  const [defects, setDefects] = useState('');
  const query = useAcceptance(projectId, acceptanceId, true);
  const payments = usePayments(projectId, true);
  const decision = useAcceptanceMutation(projectId, (fields) => decideAcceptance(projectId, acceptanceId, fields));
  const record = query.data;
  if (query.isPending) return <SkeletonText lines={5} />;
  if (query.isError) return <EmptyState title="Không mở được phiếu nghiệm thu"
    action={<Button variant="secondary" onClick={() => query.refetch()}>Thử lại</Button>} />;

  const milestones = (payments.data?.milestones ?? []).filter(({ acceptanceId: linkedId, dueType }) =>
    linkedId === record.id || (record.isHandover && dueType === 'ACCEPTANCE' && !linkedId));
  const isConfirming = dialog === 'confirm';
  return (
    <div className="space-y-4">
      <Link className="inline-flex min-h-11 items-center text-brand-text hover:underline" to={'/portal/p/' + projectId + '/approvals'}>Cần duyệt</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold md:text-2xl">{record.title}</h1>
        <AcceptanceStatus status={record.status} portal />
      </div>
      <Card><AcceptanceDetails record={record} /></Card>
      {record.status === 'CONFIRMED' && <AcceptancePdfButton projectId={projectId} id={acceptanceId} portal />}
      {record.status === 'PENDING_CUSTOMER' && milestones.length > 0 && (
        <Card>
          <h2 className="font-semibold">Đến hạn thanh toán sau khi xác nhận</h2>
          <ul className="mt-2 space-y-1">
            {milestones.map(({ id, title, remainingAmount }) => (
              <li key={id} className="flex justify-between gap-4">
                <span className="min-w-0 wrap-break-word">{title}</span>
                <span className="shrink-0 tabular-nums">{formatMoney(remainingAmount)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {record.status === 'PENDING_CUSTOMER' && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={() => setDialog('confirm')}>Xác nhận nghiệm thu</Button>
          <Button variant="secondary" onClick={() => setDialog('changes')}>Yêu cầu xử lý lại</Button>
        </div>
      )}
      {dialog && <ConfirmDialog open title={isConfirming ? 'Xác nhận nghiệm thu?' : 'Yêu cầu xử lý lại?'}
        description={isConfirming ? 'Đợt thanh toán liên quan có thể đến hạn sau khi xác nhận' : 'HouseF sẽ xử lý và gửi lại phiếu'}
        confirmLabel={isConfirming ? 'Xác nhận nghiệm thu' : 'Gửi yêu cầu xử lý lại'}
        requireReason={!isConfirming} reasonPlaceholder="Ví dụ: Kiểm tra lại đèn ở khu vực bếp…"
        loading={decision.isPending} onClose={() => setDialog(null)}
        onConfirm={(note) => decision.mutate({ confirmed: isConfirming, round: record.round, note: isConfirming ? defects : note }, {
          onSuccess: () => setDialog(null),
          onError: (error) => { if (error.response?.status === 409) setDialog(null); },
        })}>
        {isConfirming && <Textarea label="Lỗi nhỏ cần khắc phục (nếu có)" rows={3} maxLength={2000} value={defects}
          placeholder="Ví dụ: Chỉnh lại cánh tủ phòng ngủ trước ngày 15/01…" onChange={(event) => setDefects(event.target.value)} />}
      </ConfirmDialog>}
    </div>
  );
}
