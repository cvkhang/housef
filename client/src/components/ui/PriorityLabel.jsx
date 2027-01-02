import { PRIORITY_LABELS } from '../../lib/constants';
import { PRIORITY_KINDS } from './status-kinds';

// Độ ưu tiên dạng icon + chữ (DESIGN.md mục 6.4).
export default function PriorityLabel({ priority }) {
  const kind = PRIORITY_KINDS[priority];
  if (!kind) return '—';
  const { icon: Icon, color } = kind;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium whitespace-nowrap ${color}`}>
      <Icon size={14} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      {PRIORITY_LABELS[priority]}
    </span>
  );
}
