import { useState } from 'react';
import Button from '../../../components/ui/Button';
import Drawer from '../../../components/ui/Drawer';
import Input from '../../../components/ui/Input';
import Textarea from '../../../components/ui/Textarea';
import { formatNumber } from '../../../lib/format';

export default function MaterialReceiptForm({ request, action, mutation, onClose, onError }) {
  const editing = action === 'receipt';
  const ordered = Number(request.quantity);
  const received = Number(request.receivedQuantity);
  // Làm tròn 2 chữ số như cột DECIMAL(12,2), tránh sai số khi trừ số thập phân.
  const remaining = Number((ordered - received).toFixed(2));
  const initial = String(editing ? received : remaining);
  const [quantity, setQuantity] = useState(initial);
  const [note, setNote] = useState('');
  const [revision] = useState(request.revision);
  const amount = Number(quantity);
  const inRange = quantity !== '' && (editing ? amount >= 0 && amount <= ordered : amount > 0 && amount <= remaining);
  const valid = inRange && (!editing || (note.trim() && amount !== received));
  const title = editing ? 'Sửa số đã nhận' : 'Ghi nhận hàng về';

  return (
    <Drawer open onClose={onClose} title={title} description={request.name} dirty={quantity !== initial || Boolean(note)}
      footer={<Button type="submit" form="material-receipt" disabled={!valid} loading={mutation.isPending}>{title}</Button>}>
      <form id="material-receipt" className="space-y-4" onSubmit={(event) => {
        event.preventDefault();
        if (valid) mutation.mutate({ action, quantity, note, revision }, { onSuccess: onClose, onError });
      }}>
        <Input label={(editing ? 'Tổng đã nhận' : 'Số lượng nhận lần này') + ' (' + request.unit + ')'} type="number" inputMode="decimal"
          min={editing ? '0' : '0.01'} max={editing ? ordered : remaining} step="0.01" required
          value={quantity} onChange={(event) => setQuantity(event.target.value)}
          hint={'Đã nhận ' + formatNumber(received) + ' trên ' + formatNumber(ordered) + ' ' + request.unit}
          error={quantity !== '' && !inRange ? 'Số lượng không vượt ' + formatNumber(editing ? ordered : remaining) + ' ' + request.unit : null} />
        <Textarea label={editing ? 'Lý do sửa' : 'Ghi chú'} required={editing} maxLength={2000} value={note}
          placeholder={editing ? 'Ví dụ: Đếm lại thiếu 1 tấm…' : 'Ví dụ: Đúng mã màu, trả lại 1 tấm bị xước…'}
          onChange={(event) => setNote(event.target.value)} />
      </form>
    </Drawer>
  );
}
