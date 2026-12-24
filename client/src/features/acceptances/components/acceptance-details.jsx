
import { useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import ApprovalTimeline from '../../../components/ui/ApprovalTimeline';
import Button from '../../../components/ui/Button';
import StatusLabel from '../../../components/ui/StatusLabel';
import { ACCEPTANCE_STATUS } from '../../../lib/constants';
import { PORTAL_ACCEPTANCE_STATUS } from '../../portal/portal-labels';
import { saveBlob } from '../../../lib/utils';
import { fetchAcceptancePdf } from '../api/acceptance-api';

export function AcceptanceStatus({ status, portal = false }) {
  const { label, kind } = (portal ? PORTAL_ACCEPTANCE_STATUS : ACCEPTANCE_STATUS)[status];
  return <StatusLabel kind={kind}>{label}</StatusLabel>;
}

export function AcceptancePdfButton({ projectId, id, portal }) {
  const pdf = useMutation({
    mutationFn: () => fetchAcceptancePdf(projectId, id, portal),
    onSuccess: (blob) => saveBlob(blob, 'bien-ban-nghiem-thu-NT-' + id + '.pdf'),
  });
  return <Button variant="secondary" icon={Download} loading={pdf.isPending} onClick={() => pdf.mutate()}>Tải biên bản PDF</Button>;
}

export function AcceptanceDetails({ record }) {
  return (
    <div className="space-y-5">
      {record.description && <p className="wrap-break-word whitespace-pre-wrap">{record.description}</p>}
      <section>
        <h3 className="font-semibold">Công việc nghiệm thu</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {record.tasks.map(({ id, title }) => <li key={id} className="wrap-break-word">{title}</li>)}
        </ul>
      </section>
      <ApprovalTimeline title="Lịch sử nghiệm thu" items={record.history.map((event) => ({
        id: event.round + '-' + event.status,
        actor: event.customer ?? (event.status === 'PENDING_CUSTOMER' ? 'HouseF' : 'Khách hàng'),
        action: ACCEPTANCE_STATUS[event.status].action + ' · lần ' + event.round,
        kind: ACCEPTANCE_STATUS[event.status].kind, at: event.at, note: event.note,
      }))} />
    </div>
  );
}
