
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import DateInput from '../../../components/ui/DateInput';
import Drawer from '../../../components/ui/Drawer';
import Input from '../../../components/ui/Input';
import Textarea from '../../../components/ui/Textarea';
import StatusLabel from '../../../components/ui/StatusLabel';
import { PAYMENT_STATUS } from '../../../lib/constants';
import { formatDateVN, formatMoney } from '../../../lib/format';
import { savePlan } from '../api/payment-api';
import { usePaymentMutation } from '../hooks/use-payments';

const newMilestone = (fields) => ({
  key: crypto.randomUUID(), title: '', percentage: '', dueType: 'DATE', dueDate: null, isSettlement: false, ...fields,
});
const initialRows = (milestones) => {
  if (!milestones.length) return [newMilestone(), newMilestone({ title: 'Quyết toán', isSettlement: true })];
  return milestones.map((row) => ({ ...row, key: row.id ?? crypto.randomUUID(), percentage: String(Number(row.percentage)) }));
};
// Khoản thu gắn với đợt nên đợt đã thu phải giữ nguyên.
const isLocked = (row) => Number(row.paidAmount ?? 0) > 0;
// Cộng bằng số nguyên (0,01 %) để tránh sai số của số thực.
const totalUnits = (rows) => rows.reduce((total, { percentage }) => total + Math.round(Number(percentage) * 100), 0);

export default function PaymentPlanForm({ projectId, summary, milestones, isFirst, onClose }) {
  const [rows, setRows] = useState(() => initialRows(milestones));
  const [reason, setReason] = useState('');
  const [dirty, setDirty] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const settlementIndex = rows.findIndex((row) => row.isSettlement);
  const settlement = rows[settlementIndex];
  const lastLockedIndex = rows.findLastIndex(isLocked);
  const total = totalUnits(rows);
  // Tỷ lệ tính trên giá trị lúc ký, phát sinh cộng vào đợt quyết toán, giống cách server tính.
  const originalValue = BigInt(summary.originalValue);
  const changes = BigInt(summary.currentValue) - originalValue;
  const amountOf = (row) => (originalValue * BigInt(totalUnits([row])) + 5000n) / 10000n;
  const amountText = (row) => {
    if (row !== settlement) return formatMoney(amountOf(row));
    // Phần lẻ do làm tròn nằm ở đợt quyết toán.
    const base = total === 10000
      ? rows.reduce((rest, other) => (other === row ? rest : rest - amountOf(other)), originalValue)
      : amountOf(row);
    if (changes === 0n) return formatMoney(base);
    return formatMoney(base) + (changes > 0n ? ' + ' : ' − ') + 'phát sinh ' + formatMoney(changes > 0n ? changes : -changes);
  };
  const save = usePaymentMutation(projectId, (fields) => savePlan(projectId, fields));

  const update = (key, fields) => {
    setDirty(true);
    setRows((previous) => previous.map((row) => (row.key === key ? { ...row, ...fields } : row)));
  };

  const insertAt = (index, fields) => {
    setDirty(true);
    setRows((previous) => previous.toSpliced(index, 0, newMilestone(fields)));
  };

  // Đợt đã thu không tính: khách có thể trả sớm, đợt thêm sau vẫn đến hạn trước ngày cũ của nó.
  const isBeforePrevious = (row) => rows.slice(0, rows.indexOf(row)).some((other) => !isLocked(other) && other.dueDate > row.dueDate);
  const errorsOf = (row) => ({
    title: !row.title.trim() && 'Nhập tên đợt',
    percentage: !(Number(row.percentage) > 0 && /^\d+(\.\d{1,2})?$/.test(row.percentage)) && 'Lớn hơn 0, tối đa 2 số lẻ',
    dueDate: (!row.dueDate && 'Chọn ngày') || (row.dueDate < summary.signedDate && 'Không trước ngày ký hợp đồng')
      || (isBeforePrevious(row) && 'Không sớm hơn đợt trước'),
  });

  const submit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    const invalid = rows.some((row) => !isLocked(row) && Object.values(errorsOf(row)).some(Boolean));
    if (invalid || total !== 10000 || (!isFirst && !reason.trim())) return;
    save.mutate({ reason, milestones: rows.map(({ id, title, percentage, dueType, dueDate, isSettlement }) => ({
      id, title, percentage: String(percentage), dueType, dueDate, isSettlement,
    })) }, { onSuccess: onClose });
  };

  const renderRow = (row, index) => {
    const heading = (
      <div className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 md:min-h-8">
        <h3 className="font-semibold">Đợt {index + 1}</h3>
        {row.isSettlement && <Badge>Quyết toán</Badge>}
        {!isLocked(row) && totalUnits([row]) > 0 && (
          <p className="text-sm tabular-nums text-text-secondary">{amountText(row)}</p>
        )}
      </div>
    );
    const insertButton = index < settlementIndex - 1 && index >= lastLockedIndex && rows.length < 20 && (
      <Button variant="ghost" size="sm" icon={Plus} aria-label={'Chèn đợt sau đợt ' + (index + 1)} title="Chèn đợt phía sau"
        onClick={() => insertAt(index + 1)} />
    );
    if (isLocked(row)) {
      return (
        <section key={row.key} className="border-b border-border pb-4">
          <div className="flex items-start gap-2">{heading}{insertButton}</div>
          <p className="wrap-break-word">{row.title}</p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm tabular-nums">
            <p className="text-text-secondary">
              {row.percentage.replace('.', ',')} % · {amountText(row)} · {formatDateVN(row.dueDate)}
            </p>
            <StatusLabel kind={PAYMENT_STATUS[row.status].kind}>Đã thu {formatMoney(row.paidAmount)}</StatusLabel>
          </div>
        </section>
      );
    }
    const errors = submitted ? errorsOf(row) : {};
    return (
      <section key={row.key} className="space-y-3 border-b border-border pb-5">
        <div className="flex items-start gap-2">
          {heading}
          {insertButton}
          {!row.isSettlement && <Button variant="ghost" size="sm" icon={X} aria-label={'Bỏ đợt ' + (index + 1)} title="Bỏ đợt" onClick={() => {
            setDirty(true);
            setRows((previous) => previous.filter(({ key }) => key !== row.key));
          }} />}
        </div>
        <Input label="Tên đợt" maxLength={200} value={row.title} error={errors.title}
          onChange={(event) => update(row.key, { title: event.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Tỷ lệ (%)" type="number" min="0.01" max="100" step="0.01" value={row.percentage} error={errors.percentage}
            onChange={(event) => update(row.key, { percentage: event.target.value })} />
          <DateInput label={row.dueType === 'WARRANTY_END' ? 'Hết bảo hành' : 'Ngày đến hạn'}
            value={row.dueDate} error={errors.dueDate} onChange={(dueDate) => update(row.key, { dueDate })} />
        </div>
      </section>
    );
  };

  return (
    <Drawer open onClose={onClose} dirty={dirty} size="lg" title="Lịch thanh toán"
      footer={(
        <>
          <p aria-live="polite" className={'order-1 text-sm tabular-nums sm:order-none sm:mr-auto sm:self-center ' + (total === 10000 ? 'text-text-secondary' : 'text-danger')}>
            Tổng {(total / 100).toLocaleString('vi-VN')}{total !== 10000 && ' / 100'} %
          </p>
          <Button type="submit" form="payment-plan" loading={save.isPending}>Gửi khách duyệt</Button>
        </>
      )}>
      <form id="payment-plan" className="space-y-5" onSubmit={submit} noValidate>
        {rows.slice(0, settlementIndex).map(renderRow)}
        {lastLockedIndex < settlementIndex && (
          <Button variant="secondary" icon={Plus} disabled={rows.length >= 20} onClick={() => insertAt(settlementIndex)}>Thêm đợt</Button>
        )}
        {rows.slice(settlementIndex).map((row, offset) => renderRow(row, settlementIndex + offset))}
        {rows.length === settlementIndex + 1 && (
          <Button variant="secondary" icon={Plus} disabled={rows.length >= 20}
            onClick={() => insertAt(rows.length, { title: 'Giữ lại bảo hành', dueType: 'WARRANTY_END' })}>Giữ lại bảo hành</Button>
        )}
        <Textarea label={isFirst ? 'Ghi chú cho khách (nếu có)' : 'Lý do điều chỉnh'} maxLength={2000} rows={2} value={reason}
          placeholder={isFirst ? 'Ví dụ: Đợt 2 thu khi lắp xong thùng tủ bếp…' : 'Ví dụ: Khách đề nghị chia nhỏ đợt cuối, đồng ý qua Zalo…'}
          error={submitted && !isFirst && !reason.trim() && 'Nhập lý do'}
          onChange={(event) => { setDirty(true); setReason(event.target.value); }} />
      </form>
    </Drawer>
  );
}
