import { STATUS_KINDS } from './status-kinds';

/**
 * Trạng thái dạng icon + chữ trên nền nhạt cùng tông (DESIGN.md mục 6.4).
 *
 * <StatusLabel kind="waiting">Chờ khách duyệt</StatusLabel>
 * Với trạng thái có sẵn: <StatusLabel kind={TASK_STATUS_KINDS[s]}>{TASK_STATUS_LABELS[s]}</StatusLabel>
 */
export default function StatusLabel({ kind = 'todo', children, className = '' }) {
  const { icon: Icon, color, bg } = STATUS_KINDS[kind] ?? STATUS_KINDS.todo;
  return (
    <span className={`inline-flex h-6 max-w-full items-center gap-1 rounded-sm px-2 align-middle text-sm font-medium whitespace-nowrap ${color} ${bg} ${className}`}>
      <Icon size={14} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
      <span className="truncate">{children}</span>
    </span>
  );
}
