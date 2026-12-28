
import { useState } from 'react';
import Button from '../../../components/ui/Button';
import DateInput from '../../../components/ui/DateInput';
import Drawer from '../../../components/ui/Drawer';
import Input from '../../../components/ui/Input';
import Pagination from '../../../components/ui/Pagination';
import Select from '../../../components/ui/Select';
import Textarea from '../../../components/ui/Textarea';
import { SkeletonText } from '../../../components/ui/Skeleton';
import { PAYMENT_DUE_TYPE } from '../../../lib/constants';
import { formatDateVN, formatMoney } from '../../../lib/format';
import { useAcceptances } from '../../acceptances/hooks/use-acceptances';
import { savePlan } from '../api/payment-api';
import { usePaymentMutation } from '../hooks/use-payments';

const dueTypes = Object.entries(PAYMENT_DUE_TYPE).map(([value, label]) => ({ value, label }));
const newMilestone = () => ({
  key: crypto.randomUUID(), title: '', percentage: '', dueType: 'DATE', dueDate: null, acceptanceId: null, isSettlement: false,
});
// Khoản thu gắn với đợt nên đợt đã thu phải giữ nguyên.
const isLocked = (row) => Number(row.paidAmount ?? 0) > 0;
// Cộng bằng số nguyên (0,01 %) để tránh sai số của số thực.
const totalUnits = (rows) => rows.reduce((total, { percentage }) => total + Math.round(Number(percentage) * 100), 0);

export default function PaymentPlanForm({ projectId, milestones, onClose }) {
  const [rows, setRows] = useState(() => milestones.length ? milestones.map((row) => ({ ...row, key: row.id, percentage: String(Number(row.percentage)) })) : [newMilestone()]);
  const [reason, setReason] = useState('');
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const hasLocked = rows.some(isLocked);
  const lockedSettlement = rows.some((row) => isLocked(row) && row.isSettlement);
  const needsAcceptance = rows.some((row) => !isLocked(row) && row.dueType === 'ACCEPTANCE');
  const acceptances = useAcceptances(projectId, false, { page, limit: 20 }, needsAcceptance);
  const save = usePaymentMutation(projectId, (fields) => savePlan(projectId, fields));

  const update = (key, fields) => {
    setDirty(true);
    setError(null);
    setRows((previous) => previous.map((row) => {
      if (row.key === key) return { ...row, ...fields };
      if (fields.isSettlement) return { ...row, isSettlement: false };
      return row;
    }));
  };

  const insertAt = (index) => {
    setDirty(true);
    setError(null);
    setRows((previous) => previous.toSpliced(index, 0, newMilestone()));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!rows.some(({ isSettlement }) => isSettlement)) {
      setError('Cần một đợt đến hạn "Sau nghiệm thu" được đánh dấu là đợt quyết toán');
      return;
    }
    if (rows.some((row) => row.dueType !== 'ACCEPTANCE' && !row.dueDate)) {
      setError('Điền ngày đến hạn cho từng đợt');
      return;
    }
    if (totalUnits(rows) !== 10000) {
      setError('Tổng tỷ lệ các đợt phải bằng 100 %');
      return;
    }
    save.mutate({ reason, milestones: rows.map(({ id, title, percentage, dueType, dueDate, acceptanceId, isSettlement }) => ({
      id, title, percentage: String(percentage), dueType, dueDate, acceptanceId, isSettlement,
    })) }, { onSuccess: onClose });
  };

  return (
    <Drawer open onClose={onClose} dirty={dirty} size="lg" title="Lịch thanh toán"
      description="Tổng tỷ lệ phải bằng 100 %, chênh lệch phát sinh tính vào đợt quyết toán"
      footer={<Button type="submit" form="payment-plan" loading={save.isPending}>Lưu lịch thanh toán</Button>}>
      <form id="payment-plan" className="space-y-5" onSubmit={submit}>
        {needsAcceptance && (
          <div className="space-y-2">
            {acceptances.isPending ? <SkeletonText lines={2} /> : acceptances.isError ? (
              <Button variant="secondary" onClick={() => acceptances.refetch()}>Thử tải lại phiếu nghiệm thu</Button>
            ) : (
              <Pagination page={page} totalPages={acceptances.data.totalPages} total={acceptances.data.total} onChange={setPage} />
            )}
          </div>
        )}
        {rows.map((row, index) => {
          const insertButton = index < rows.length - 1 && rows.length < 20 && (
            <Button variant="ghost" onClick={() => insertAt(index + 1)}>Chèn đợt sau đợt {index + 1}</Button>
          );
          if (isLocked(row)) {
            return (
              <section key={row.key} className="space-y-1 border-b border-border pb-4">
                <h3 className="font-semibold">Đợt {index + 1}</h3>
                <p className="wrap-break-word">{row.title}</p>
                <p className="text-sm tabular-nums text-text-secondary">
                  {row.percentage.replace('.', ',')} % · {row.effectiveDueDate ? formatDateVN(row.effectiveDueDate) : PAYMENT_DUE_TYPE[row.dueType]}
                </p>
                <p className="text-sm tabular-nums text-text-secondary">Đã thu {formatMoney(row.paidAmount)}, không sửa được</p>
                {insertButton}
              </section>
            );
          }
          const options = (acceptances.data?.acceptances ?? []).map(({ id, title }) => ({ value: String(id), label: title }));
          if (row.acceptanceId && !options.some(({ value }) => value === String(row.acceptanceId))) {
            options.unshift({ value: String(row.acceptanceId), label: row.acceptanceTitle ?? 'Phiếu NT-' + row.acceptanceId });
          }
          options.unshift({ value: '', label: 'Gắn sau khi có phiếu' });
          return (
            <fieldset key={row.key} className="space-y-3 border-b border-border pb-4">
              <legend className="mb-1 font-semibold">Đợt {index + 1}</legend>
              <Input label="Tên đợt" required maxLength={200} value={row.title} onChange={(event) => update(row.key, { title: event.target.value })} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Tỷ lệ (%)" type="number" required min="0.01" max="100" step="0.01" value={row.percentage}
                  onChange={(event) => update(row.key, { percentage: event.target.value })} />
                <Select label="Điều kiện đến hạn" options={dueTypes} value={row.dueType}
                  onChange={(event) => update(row.key, { dueType: event.target.value, dueDate: null, acceptanceId: null, isSettlement: false })} />
              </div>
              {row.dueType === 'ACCEPTANCE' ? (
                <>
                  <Select label="Phiếu nghiệm thu" options={options} value={row.acceptanceId ?? ''}
                    onChange={(event) => update(row.key, {
                      acceptanceId: Number(event.target.value) || null, acceptanceTitle: event.target.selectedOptions[0].label,
                    })} />
                  {!lockedSettlement && <label className="flex min-h-11 items-center gap-3 text-sm">
                    <input type="checkbox" className="size-4 accent-brand" checked={row.isSettlement}
                      onChange={(event) => update(row.key, { isSettlement: event.target.checked })} />
                    Đợt quyết toán sau nghiệm thu bàn giao
                  </label>}
                </>
              ) : (
                <DateInput label={row.dueType === 'WARRANTY_END' ? 'Ngày hết hạn bảo hành' : 'Ngày đến hạn'}
                  required value={row.dueDate} onChange={(dueDate) => update(row.key, { dueDate })} />
              )}
              {insertButton}
              {rows.length > 1 && <Button variant="ghost" onClick={() => {
                setDirty(true);
                setError(null);
                setRows((previous) => previous.filter(({ key }) => key !== row.key));
              }}>Bỏ đợt {index + 1}</Button>}
            </fieldset>
          );
        })}
        <p className="text-sm tabular-nums text-text-secondary">
          Tổng tỷ lệ {(totalUnits(rows) / 100).toLocaleString('vi-VN')} %
        </p>
        {hasLocked && (
          <Textarea label="Lý do điều chỉnh" required maxLength={2000} rows={3} value={reason}
            hint="Ghi cả cách khách đã đồng ý, ví dụ qua Zalo ngày 28/12"
            onChange={(event) => { setDirty(true); setReason(event.target.value); }} />
        )}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button variant="secondary" disabled={rows.length >= 20} onClick={() => insertAt(rows.length)}>Thêm đợt thanh toán</Button>
      </form>
    </Drawer>
  );
}
