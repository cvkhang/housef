import { useState } from 'react';
import Button from '../../../components/ui/Button';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import { SkeletonText } from '../../../components/ui/Skeleton';
import { useAcceptances } from '../../acceptances/hooks/use-acceptances';
import { linkAcceptance } from '../api/payment-api';
import { usePaymentMutation } from '../hooks/use-payments';

export default function PaymentAcceptance({ projectId, milestone }) {
  const [page, setPage] = useState(1);
  const [acceptanceId, setAcceptanceId] = useState(milestone.acceptanceId ?? '');
  const acceptances = useAcceptances(projectId, false, { page, limit: 20 });
  const link = usePaymentMutation(projectId, (id) => linkAcceptance(projectId, milestone.id, id));

  if (acceptances.isPending) return <SkeletonText lines={2} />;
  if (acceptances.isError) {
    return <Button variant="secondary" onClick={() => acceptances.refetch()}>Thử tải lại phiếu nghiệm thu</Button>;
  }
  if (acceptances.data.total === 0) {
    return <p className="text-sm text-text-secondary">Chưa có phiếu nghiệm thu để gắn vào đợt này</p>;
  }
  const options = acceptances.data.acceptances.map(({ id, title }) => ({ value: String(id), label: title }));
  if (acceptanceId && !options.some(({ value }) => value === String(acceptanceId))) {
    options.unshift({ value: String(acceptanceId), label: 'Phiếu NT-' + acceptanceId });
  }
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      link.mutate(Number(acceptanceId));
    }}>
      <Select label="Phiếu nghiệm thu" required placeholder="Chọn phiếu" hint="Đợt này đến hạn khi khách xác nhận phiếu"
        options={options} value={acceptanceId} onChange={(event) => setAcceptanceId(event.target.value)} />
      <Pagination page={page} totalPages={acceptances.data.totalPages} total={acceptances.data.total} onChange={setPage} />
      <Button type="submit" variant="secondary" loading={link.isPending}
        disabled={!acceptanceId || Number(acceptanceId) === milestone.acceptanceId}>Gắn phiếu</Button>
    </form>
  );
}
