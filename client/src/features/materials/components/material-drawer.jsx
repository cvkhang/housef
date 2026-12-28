
import { useState } from 'react';
import { Pencil } from 'lucide-react';
import ApprovalTimeline from '../../../components/ui/ApprovalTimeline';
import Button from '../../../components/ui/Button';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';
import Drawer from '../../../components/ui/Drawer';
import Input from '../../../components/ui/Input';
import MoneyInput from '../../../components/ui/MoneyInput';
import Pagination from '../../../components/ui/Pagination';
import { SkeletonText } from '../../../components/ui/Skeleton';
import StatusLabel from '../../../components/ui/StatusLabel';
import Textarea from '../../../components/ui/Textarea';
import { MATERIAL_REQUEST_STATUS } from '../../../lib/constants';
import { formatDateVN, formatMoney, formatNumber } from '../../../lib/format';
import { reviewMaterial } from '../api/material-api';
import { useMaterial, useMaterialMutation } from '../hooks/use-materials';
import MaterialReceiptForm from './material-receipt-form';

const timelineActions = {
  CREATE: { action: 'gửi đề xuất', kind: 'sent' },
  APPROVE: { action: 'duyệt đề xuất', kind: 'done' },
  REJECT: { action: 'từ chối đề xuất', kind: 'rejected' },
  UPDATE_COST: { action: 'điều chỉnh chi phí', kind: 'draft' },
  RECEIVE: { action: 'ghi nhận hàng về', kind: 'done' },
  UPDATE_RECEIPT: { action: 'sửa số đã nhận', kind: 'draft' },
  CLOSE: { action: 'chốt nhận hàng', kind: 'done' },
  CANCEL: { action: 'hủy phiếu', kind: 'cancelled' },
};

const reasonDialogs = {
  reject: { title: 'Từ chối đề xuất vật tư?', description: 'Người đề xuất sẽ thấy lý do', confirmLabel: 'Từ chối đề xuất',
    reasonPlaceholder: 'Ví dụ: Công trường đã có đủ vật tư…', tone: 'danger' },
  cancel: { title: 'Hủy phiếu vật tư?', confirmLabel: 'Hủy phiếu', reasonPlaceholder: 'Ví dụ: Nhập nhầm số lượng…', tone: 'danger' },
  close: { title: 'Chốt phiếu khi chưa nhận đủ?', description: 'Phiếu không nhận thêm hàng. Kiểm tra lại chi phí theo số đã nhận',
    confirmLabel: 'Chốt phiếu', reasonPlaceholder: 'Ví dụ: Nhà cung cấp hết hàng…' },
};

export function MaterialStatus({ status }) {
  const { label, kind } = MATERIAL_REQUEST_STATUS[status];
  return <StatusLabel kind={kind}>{label}</StatusLabel>;
}

export default function MaterialDrawer({ projectId, id, onClose }) {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState(null);
  const query = useMaterial(projectId, id, { page, limit: 20 });
  const request = query.data?.request;
  const review = useMaterialMutation(projectId, ({ action: nextAction, ...fields }) => reviewMaterial(projectId, id, nextAction, fields));
  const canReview = query.data?.permissions.canReview;
  const status = request?.status;
  const bought = ['APPROVED', 'RECEIVED'].includes(status);
  const received = Number(request?.receivedQuantity);
  // Đúng với quyền ở server: nút chỉ hiện khi phiếu còn ở trạng thái xử lý được.
  const available = {
    approve: canReview && status === 'PENDING',
    reject: canReview && status === 'PENDING',
    cancel: (status === 'PENDING' && !canReview && query.data?.permissions.canRequest) || (canReview && status === 'APPROVED' && !received),
    receive: query.data?.permissions.canRequest && status === 'APPROVED',
    close: canReview && status === 'APPROVED' && received > 0,
    receipt: canReview && bought && received > 0,
    cost: canReview && bought,
  };
  const editButton = (name, label) => available[name] && (
    <Button variant="ghost" size="sm" icon={Pencil} aria-label={label} title={label} onClick={() => setAction(name)} />
  );
  const details = request && [
    ['Hạng mục', request.item?.name], ['Người đề xuất', request.requester?.fullName],
    ['Quy cách', request.specification], ['Số lượng', formatNumber(request.quantity) + ' ' + request.unit],
    ['Ngày cần', formatDateVN(request.neededOn)],
    ...(bought ? [['Đã nhận', formatNumber(request.receivedQuantity) + ' ' + request.unit, editButton('receipt', 'Sửa số đã nhận')]] : []),
    ...(request.amount != null ? [['Chi phí vật tư', formatMoney(request.amount), editButton('cost', 'Điều chỉnh chi phí')]] : []),
  ];

  const done = () => setAction(null);
  const onError = (error) => { if (error.response?.status === 409) done(); };
  if (available[action] && ['approve', 'cost'].includes(action)) {
    return <MaterialCostForm request={request} action={action} mutation={review} onClose={done} onError={onError} />;
  }
  if (available[action] && ['receive', 'receipt'].includes(action)) {
    return <MaterialReceiptForm request={request} action={action} mutation={review} onClose={done} onError={onError} />;
  }

  return (
    <>
      <Drawer open onClose={onClose} title={request?.name ?? 'Đề xuất vật tư'}
        status={request && <MaterialStatus status={request.status} />}
        footer={(available.approve || available.receive || available.cancel) && (
          <>
            {available.reject && <Button variant="secondary" onClick={() => setAction('reject')}>Từ chối</Button>}
            {available.cancel && <Button variant="secondary" onClick={() => setAction('cancel')}>Hủy phiếu</Button>}
            {available.close && <Button variant="secondary" onClick={() => setAction('close')}>Chốt phiếu</Button>}
            {available.approve && <Button onClick={() => setAction('approve')}>Duyệt đề xuất</Button>}
            {available.receive && <Button onClick={() => setAction('receive')}>Ghi nhận hàng về</Button>}
          </>
        )}>
        {query.isPending ? <SkeletonText lines={4} /> : query.isError ? (
          <Button variant="secondary" onClick={() => query.refetch()}>Thử tải lại phiếu</Button>
        ) : (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3">
              {details.filter(([, value]) => value).map(([label, value, edit]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-sm text-text-secondary">{label}</dt>
                  <dd className="flex flex-wrap items-center gap-1 wrap-break-word tabular-nums">{value}{edit}</dd>
                </div>
              ))}
            </dl>
            {request.note && <p className="wrap-break-word whitespace-pre-wrap">{request.note}</p>}
            {request.fileUrl && (
              <a href={request.fileUrl} target="_blank" rel="noreferrer" aria-label="Mở ảnh vật tư">
                <img src={request.fileUrl} alt="Ảnh vật tư đính kèm" className="max-h-56 rounded-md object-contain" />
              </a>
            )}
            <ApprovalTimeline title="Lịch sử đề xuất" items={query.data.history.map((event) => ({
              ...event, ...timelineActions[event.action],
              note: [
                event.quantity != null && 'Số lượng ' + formatNumber(event.previousQuantity) + ' → ' + formatNumber(event.quantity),
                event.receivedQuantity != null && 'Đã nhận ' + formatNumber(event.previousReceivedQuantity) + ' → ' + formatNumber(event.receivedQuantity),
                event.amount != null && (event.previousAmount != null
                  ? formatMoney(event.previousAmount) + ' → ' + formatMoney(event.amount) : formatMoney(event.amount)),
                event.note,
              ].filter(Boolean).join('\n'),
            }))} />
            <Pagination page={page} totalPages={query.data.historyPages} total={query.data.historyTotal} onChange={setPage} />
          </div>
        )}
      </Drawer>
      {available[action] && reasonDialogs[action] && (
        <ConfirmDialog open {...reasonDialogs[action]} cancelLabel="Đóng" requireReason
          loading={review.isPending} onClose={done}
          onConfirm={(note) => review.mutate({ action, note, revision: request.revision }, { onSuccess: done, onError })} />
      )}
    </>
  );
}

function MaterialCostForm({ request, action, mutation, onClose, onError }) {
  const editing = action === 'cost';
  const [amount, setAmount] = useState(editing ? Number(request.amount) : null);
  const [quantity, setQuantity] = useState(String(Number(request.quantity)));
  const [note, setNote] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [revision] = useState(request.revision);
  const valid = Number.isSafeInteger(amount) && amount >= 0 && amount <= 999999999999999
    && Number(quantity) > 0 && (!editing || (note.trim() && amount !== Number(request.amount)));
  const estimate = Number(request.item.amount);
  const otherCost = Number(request.item.actualCost) - Number(request.amount ?? 0);
  const over = otherCost + amount - estimate;
  const overText = over > 0 ? 'Vượt dự toán hạng mục ' + formatMoney(over) : null;
  const title = editing ? 'Điều chỉnh chi phí' : 'Duyệt đề xuất';
  return (
    <>
      <Drawer open onClose={onClose} title={title} description={request.name} dirty={amount !== (editing ? Number(request.amount) : null) || quantity !== String(Number(request.quantity)) || Boolean(note)}
        footer={<Button type="submit" form="material-cost" disabled={!valid} loading={mutation.isPending}>{title}</Button>}>
        <form id="material-cost" className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (valid) setConfirming(true);
        }}>
          {!editing && (
            <Input label={'Số lượng duyệt (' + request.unit + ')'} type="number" inputMode="decimal" min="0.01" max="9999999999.99" step="0.01" required
              value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          )}
          <MoneyInput label={editing ? 'Tổng chi phí sau khi mua' : 'Tổng chi phí được duyệt'} required value={amount} onChange={setAmount}
            hint={editing ? 'Hiện tại ' + formatMoney(request.amount) : 'Cho toàn bộ số lượng duyệt'} />
          <p className="text-sm text-text-secondary tabular-nums">
            Dự toán hạng mục {formatMoney(estimate)}, vật tư khác đã duyệt {formatMoney(otherCost)}
          </p>
          {overText && <p role="status" className="text-sm text-danger tabular-nums">{overText}</p>}
          <Textarea label={editing ? 'Lý do điều chỉnh' : 'Ghi chú'} required={editing} maxLength={2000} value={note}
            onChange={(event) => setNote(event.target.value)} />
        </form>
      </Drawer>
      {confirming && (
        <ConfirmDialog open title={title + '?'} description={['Chi phí vật tư ' + formatMoney(amount), overText].filter(Boolean).join('. ')}
          confirmLabel={editing ? 'Cập nhật chi phí' : 'Duyệt đề xuất'} loading={mutation.isPending} onClose={() => setConfirming(false)}
          onConfirm={() => mutation.mutate({ action, amount, note, revision, ...(editing ? {} : { quantity }) }, { onSuccess: onClose, onError })} />
      )}
    </>
  );
}
