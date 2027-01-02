import { STATUS_KINDS } from './status-kinds';

/**
 * Trạng thái dạng icon + chữ, không nền, không viền (DESIGN.md mục 6.4).
 *
 * <StatusLabel kind="waiting">Chờ khách duyệt</StatusLabel>
 * Với trạng thái có sẵn: <StatusLabel kind={TASK_STATUS_KINDS[s]}>{TASK_STATUS_LABELS[s]}</StatusLabel>
 */
export default function StatusLabel({ kind = 'todo', children, className = '' }) {
  const { icon: Icon, color } = STATUS_KINDS[kind] ?? STATUS_KINDS.todo;
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 align-middle text-sm font-medium whitespace-nowrap ${color} ${className}`}>
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <span className="truncate">{children}</span>
    </span>
  );
}
