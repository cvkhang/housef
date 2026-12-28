import { useState } from 'react';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';
import { SkeletonText } from '../../../components/ui/Skeleton';
import { useAcceptances } from '../../acceptances/hooks/use-acceptances';
import { linkAcceptance } from '../api/payment-api';
import { usePaymentMutation } from '../hooks/use-payments';

export default function PaymentAcceptance({ projectId, milestone, usedIds }) {
  const [acceptanceId, setAcceptanceId] = useState(milestone.acceptanceId ?? '');
  const acceptances = useAcceptances(projectId, false, { page: 1, limit: 100 });
  const link = usePaymentMutation(projectId, (id) => linkAcceptance(projectId, milestone.id, id));

  if (acceptances.isPending) return <SkeletonText lines={2} />;
  if (acceptances.isError) {
    return <Button variant="secondary" onClick={() => acceptances.refetch()}>Thử tải lại phiếu nghiệm thu</Button>;
  }
  const available = acceptances.data.acceptances.filter(({ id, isHandover }) => !isHandover && !usedIds.includes(id));
  if (available.length === 0) {
    return <p className="text-sm text-text-secondary">Chưa có phiếu giai đoạn để gắn</p>;
  }
  const options = available.map(({ id, title }) => ({ value: String(id), label: title }));
  if (acceptanceId && !options.some(({ value }) => value === String(acceptanceId))) {
    options.unshift({ value: String(acceptanceId), label: 'Phiếu NT-' + acceptanceId });
  }
  return (
    <form className="flex items-end gap-2" onSubmit={(event) => {
      event.preventDefault();
      link.mutate(Number(acceptanceId));
    }}>
      <Select className="min-w-0 flex-1" label="Phiếu giai đoạn" placeholder="Chọn phiếu"
        options={options} value={acceptanceId} onChange={(event) => setAcceptanceId(event.target.value)} />
      <Button type="submit" variant="secondary" loading={link.isPending}
        disabled={!acceptanceId || Number(acceptanceId) === milestone.acceptanceId}>Gắn phiếu</Button>
    </form>
  );
}
