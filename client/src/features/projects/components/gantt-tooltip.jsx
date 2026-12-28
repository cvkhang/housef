import ChartTooltipContent from '@/components/ui/chart-tooltip-content'
import { TASK_STATUS_LABELS } from '@/lib/constants'
import { formatDateTimeVN, formatDateVN } from '@/lib/format'

const MAX_CHANGES = 6

const statusLabel = (status) => TASK_STATUS_LABELS[status] || status

export default function GanttTooltip({ statusStyle, task, changes, x, y }) {
  const hiddenCount = Math.max(0, changes.length - MAX_CHANGES)
  const payload = [
    {
      color: statusStyle[task.status]?.bg,
      dataKey: 'status',
      name: 'Trạng thái',
      value: statusLabel(task.status),
    },
    {
      dataKey: 'assignee',
      name: 'Phụ trách',
      value: task.assignee?.fullName || 'Chưa giao',
    },
    {
      dataKey: 'dueDate',
      name: 'Hạn chót',
      value: task.dueDate ? formatDateVN(task.dueDate) : '—',
    },
  ]

  const isLowerHalf = y > window.innerHeight / 2

  return (
    <div
      className="fixed z-[9999] pointer-events-none"
      style={{
        top: isLowerHalf ? undefined : y + 16,
        bottom: isLowerHalf ? window.innerHeight - y + 16 : undefined,
        left: Math.max(8, x + 16 > window.innerWidth - 320 ? x - 320 : x + 16),
      }}
    >
      <ChartTooltipContent
        active
        payload={payload}
        title={task.title}
        valueFormatter={(value) => value}
      >
        {changes.length > 0 && (
          <div className="mt-2 border-t border-border pt-2 text-xs">
            <p className="font-medium text-text-secondary">Đổi trạng thái ({changes.length} lần)</p>
            {hiddenCount > 0 && <p className="mt-1 text-text-secondary">{hiddenCount} lần trước đó</p>}
            <ol className="mt-1 flex flex-col gap-1">
              {changes.slice(-MAX_CHANGES).map((change) => (
                <li key={change.id}>
                  <span className="text-text-secondary tabular-nums">{formatDateTimeVN(change.atMs)}</span>
                  <span className="block text-text">{statusLabel(change.from)} → {statusLabel(change.to)}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </ChartTooltipContent>
    </div>
  )
}
