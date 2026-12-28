import { useMemo, useRef, useEffect, useState } from 'react'
import { TASK_STATUS_LABELS } from '@/lib/constants'
import { CHART_THEME } from '@/components/ui/chart-coordinate'
import Card from '@/components/ui/Card'
import GanttTooltip from './gantt-tooltip'
import { DAY_MS, buildTaskTimeline, getDeadlineMs, groupCloseChanges, isClosedStatus } from './gantt-timeline'
import { ZoomIn, ZoomOut } from 'lucide-react'


const STATUS_STYLE = {
  TODO: { bg: CHART_THEME.gridStrong, label: 'text-text-secondary' },
  IN_PROGRESS: { bg: CHART_THEME.axis, label: 'text-text' },
  PENDING_REVIEW: { bg: CHART_THEME.warning, label: 'text-text' },
  DONE: { bg: CHART_THEME.success, label: 'text-success' },
  CANCELLED: { bg: CHART_THEME.muted, label: 'text-text-secondary' },
}

const OVERDUE_STYLE = { bg: CHART_THEME.error }
const HATCH_PATTERN = `repeating-linear-gradient(45deg, ${CHART_THEME.error}, ${CHART_THEME.error} 2px, transparent 2px, transparent 4px)`
const OVERDUE_OVERLAY = `repeating-linear-gradient(45deg, rgba(238, 125, 119, 0.5), rgba(238, 125, 119, 0.5) 6px, transparent 6px, transparent 12px)`


// Kích thước tính bằng px, không theo giờ, nên mốc luôn nhìn thấy mà không làm sai độ dài các đoạn.
const CLUSTER_PX = 20
const CLOSED_CAP_PX = 6

export default function GanttChart({ tasks = [], projectStart, projectEnd }) {
  const scrollRef = useRef(null)
  const [scale, setScale] = useState(1)
  const [baseWidth, setBaseWidth] = useState(28)
  const [tooltip, setTooltip] = useState({ visible: false, x: 0, y: 0, task: null, changes: [] })
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000) // update every minute
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!scrollRef.current) return
    const observer = new ResizeObserver((entries) => {
      const cw = entries[0].contentRect.width
      if (cw > 0) setBaseWidth(cw / 14)
    })
    observer.observe(scrollRef.current)
    return () => observer.disconnect()
  }, [])

  const colWidth = Math.max(12, baseWidth * scale)

  // Compute date range from task boundaries
  const { days, startDate, totalDays } = useMemo(() => {
    let minDateMs = projectStart ? new Date(projectStart).getTime() : new Date().getTime()
    let maxDateMs = projectEnd ? new Date(projectEnd).getTime() : new Date().getTime() + 30 * 24 * 3600 * 1000

    tasks.forEach(t => {
      const taskStart = t.createdAt ? new Date(t.createdAt).getTime() : new Date().getTime()
      const taskEnd = t.dueDate ? new Date(t.dueDate).getTime() : taskStart + 7 * 86400000
      minDateMs = Math.min(minDateMs, taskStart)
      maxDateMs = Math.max(maxDateMs, taskEnd)

      t.activityLogs?.forEach(log => {
        if (log.createdAt) {
          const logTime = new Date(log.createdAt).getTime()
          minDateMs = Math.min(minDateMs, logTime)
          maxDateMs = Math.max(maxDateMs, logTime)
        }
      })
    })

    const rangeStart = new Date(minDateMs)
    rangeStart.setDate(rangeStart.getDate() - 3)
    // Normalize to local midnight so day columns align with parseDateLocal
    rangeStart.setHours(0, 0, 0, 0)
    const rangeEnd = new Date(maxDateMs)
    rangeEnd.setDate(rangeEnd.getDate() + 5)

    const total = Math.max(7, Math.ceil((rangeEnd - rangeStart) / (1000 * 60 * 60 * 24)))
    const dayList = []
    const d = new Date(rangeStart)
    for (let i = 0; i < total; i++) {
      dayList.push(new Date(d))
      d.setDate(d.getDate() + 1)
    }
    return { days: dayList, startDate: rangeStart, totalDays: total }
  }, [projectStart, projectEnd, tasks])

  // Scroll to today on mount
  useEffect(() => {
    if (!scrollRef.current || baseWidth === 28) return
    const today = new Date()
    const dayOffset = Math.floor((today - startDate) / (1000 * 60 * 60 * 24))
    const containerWidth = scrollRef.current.clientWidth
    scrollRef.current.scrollLeft = Math.max(0, dayOffset * colWidth - containerWidth / 3)
  }, [startDate, colWidth, baseWidth])

  const today = new Date()
  const todayIndex = days.findIndex(d =>
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  )

  // Sort tasks: active first, then by due date
  const sortedTasks = useMemo(() => {
    const order = { IN_PROGRESS: 0, PENDING_REVIEW: 1, TODO: 2, DONE: 3, CANCELLED: 4 }
    return [...tasks].sort((a, b) => {
      const diff = (order[a.status] ?? 5) - (order[b.status] ?? 5)
      if (diff !== 0) return diff
      return new Date(a.dueDate || '9999') - new Date(b.dueDate || '9999')
    })
  }, [tasks])

  const isOverdue = (t) =>
    !!t.dueDate && !isClosedStatus(t.status) && currentTime.getTime() >= getDeadlineMs(t.dueDate)

  const formatDay = (d) => d.getDate()

  const handleZoomIn = () => setScale(prev => Math.min(prev + 0.25, 4))
  const handleZoomOut = () => setScale(prev => Math.max(prev - 0.25, 0.25))

  if (tasks.length === 0) {
    return (
      <Card className="flex flex-col items-center justify-center gap-3 h-64">
        <span className="text-text-secondary text-xs font-semibold">
          Chưa có công việc nào
        </span>
      </Card>
    )
  }

  const gridW = totalDays * colWidth
  const LEFT_COL = 220

  return (
    <Card padded={false}>
      <div className="p-6 md:p-8 border-b border-border space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h3 className="text-lg font-semibold text-text">
              Biểu đồ Gantt
            </h3>
          </div>

          <div className="flex items-center bg-subtle overflow-hidden">
            <button onClick={handleZoomOut} disabled={scale <= 0.25} className="p-2 text-text-secondary hover:bg-brand hover:text-on-brand transition-colors disabled:opacity-30 cursor-pointer">
              <ZoomOut size={14} />
            </button>
            <span className="px-3 text-xs font-semibold text-text tabular-nums">{Math.round(scale * 100)}%</span>
            <button onClick={handleZoomIn} disabled={scale >= 4} className="p-2 text-text-secondary hover:bg-brand hover:text-on-brand transition-colors disabled:opacity-30 cursor-pointer">
              <ZoomIn size={14} />
            </button>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-x-5 gap-y-2">
          {Object.entries(TASK_STATUS_LABELS).map(([key, label]) => (
            <div key={key} className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: STATUS_STYLE[key]?.bg }} />
              <span className="text-xs font-semibold text-text-secondary">{label}</span>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 shrink-0" style={{ background: HATCH_PATTERN }} />
            <span className="text-xs font-semibold text-danger">Quá hạn</span>
          </div>
        </div>
      </div>

      {/* Main grid: fixed left + scrollable right */}
      <div style={{ display: 'grid', gridTemplateColumns: `${LEFT_COL}px 1fr`, overflow: 'hidden' }}>

        {/* LEFT: Task names */}
        <div className="border-r border-border bg-surface z-10">
          {/* Header */}
          <div className="h-10 flex items-end px-4 pb-1.5 border-b border-border bg-surface">
            <span className="text-xs font-semibold text-text-secondary">
              Công việc ({sortedTasks.length})
            </span>
          </div>
          {/* Rows */}
          {sortedTasks.map((task) => {
            const overdue = isOverdue(task)
            const statusStyle = overdue ? OVERDUE_STYLE : (STATUS_STYLE[task.status] || STATUS_STYLE.TODO)
            return (
              <div key={task.id} className="h-9 flex items-center gap-2.5 px-4 border-b border-border hover:bg-subtle transition-colors group">
                <div className="w-2 h-2 shrink-0" style={{ backgroundColor: statusStyle.bg }} />
                <span className="text-xs font-medium text-text truncate flex-1 group-hover:text-brand-text transition-colors">
                  {task.title}
                </span>
              </div>
            )
          })}
        </div>

        {/* RIGHT: Scrollable timeline */}
        <div ref={scrollRef} style={{ overflowX: 'auto', overflowY: 'hidden' }} className="relative">
          <div style={{ width: `${gridW}px`, minWidth: `${gridW}px` }}>
            {/* Date header */}
            <div className="h-10 flex border-b border-border bg-surface">
              {days.map((day, i) => {
                const isToday = i === todayIndex
                const isFirst = day.getDate() === 1
                const isSun = day.getDay() === 0
                return (
                  <div
                    key={day.toISOString()}
                    className={`shrink-0 flex flex-col items-center justify-end pb-1 relative
 ${isToday ? 'bg-brand-soft' : isSun ? 'bg-surface' : ''}
 ${isFirst ? 'border-l border-border' : ''}`}
                    style={{ width: `${colWidth}px` }}
                  >
                    {isFirst && (
                      <span className="absolute top-0.5 left-1 text-xs font-semibold text-text-secondary">
                        {['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'][day.getMonth()]}
                      </span>
                    )}
                    <span className={`text-xs tabular-nums font-semibold ${isToday ? 'text-brand-text' : isSun ? 'text-text-secondary' : 'text-text-secondary'}`}>
                      {formatDay(day)}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Task bar rows */}
            {sortedTasks.map((task) => {
              const overdue = isOverdue(task)
              const { startMs, endMs, deadlineMs, segments, changes } = buildTaskTimeline(task, currentTime.getTime())

              const toPx = (ms) => Math.min(gridW, Math.max(0, ((ms - startDate.getTime()) / DAY_MS) * colWidth))
              const startPx = toPx(startMs)
              const barPx = Math.max(12, toPx(endMs) - startPx)
              const isClosed = isClosedStatus(task.status)
              const clusterMaxLeft = barPx - CLUSTER_PX - (isClosed ? CLOSED_CAP_PX : 0)

              const showTooltip = (e, shownChanges) =>
                setTooltip({ visible: true, x: e.clientX, y: e.clientY, task, changes: shownChanges })

              return (
                <div key={task.id} className="h-9 relative border-b border-border group">
                  {/* Background column shading */}
                  <div className="absolute inset-0 flex pointer-events-none">
                    {days.map((day, j) => (
                      <div
                        key={day.toISOString()}
                        className={`h-full border-r border-border ${j === todayIndex ? 'bg-brand-soft' : day.getDay() === 0 ? 'bg-surface' : ''}`}
                        style={{ width: `${colWidth}px` }}
                      />
                    ))}
                  </div>

                  {/* Today vertical marker (real-time position) */}
                  {todayIndex >= 0 && (
                    <div
                      className="absolute top-0 bottom-0 w-px bg-danger z-10 pointer-events-none"
                      style={{ 
                        left: `${todayIndex * colWidth + (currentTime.getHours() / 24 + currentTime.getMinutes() / 1440 + currentTime.getSeconds() / 86400) * colWidth}px` 
                      }}
                    />
                  )}

                  {/* Bar container with tooltip */}
                  <div
                    className={`absolute top-1.5 h-6 z-20 cursor-default ${overdue ? 'animate-pulse' : ''}`}
                    style={{ left: `${startPx}px`, width: `${barPx}px` }}
                    onMouseMove={(e) => showTooltip(e, changes)}
                    onMouseLeave={() => setTooltip(prev => ({ ...prev, visible: false }))}
                  >
                    {segments.map((seg) => {
                      const left = toPx(seg.startMs) - startPx
                      const width = toPx(seg.endMs) - startPx - left
                      const lateLeft = deadlineMs ? Math.max(0, toPx(deadlineMs) - startPx - left) : width
                      return (
                        <div
                          key={seg.startMs}
                          className="absolute inset-y-0 overflow-hidden"
                          style={{ left: `${left}px`, width: `${width}px`, backgroundColor: (STATUS_STYLE[seg.status] || STATUS_STYLE.TODO).bg }}
                        >
                          {lateLeft < width && !isClosedStatus(seg.status) && (
                            <div className="absolute inset-y-0 right-0" style={{ left: `${lateLeft}px`, background: OVERDUE_OVERLAY }} />
                          )}
                        </div>
                      )
                    })}

                    {isClosed && (
                      <div
                        className="absolute inset-y-0 right-0 border-l border-surface"
                        style={{ width: `${CLOSED_CAP_PX}px`, backgroundColor: STATUS_STYLE[task.status].bg }}
                      />
                    )}

                    {groupCloseChanges(changes, colWidth, CLUSTER_PX).map((group) => {
                      const middlePx = (toPx(group[0].atMs) + toPx(group.at(-1).atMs)) / 2 - startPx
                      const left = Math.max(0, Math.min(middlePx - CLUSTER_PX / 2, clusterMaxLeft))
                      return (
                        <div
                          key={group[0].id}
                          className="absolute inset-y-0.5 flex items-center justify-center rounded border border-border-strong bg-surface text-xs font-semibold text-text tabular-nums"
                          style={{ left: `${left}px`, width: `${CLUSTER_PX}px` }}
                          onMouseMove={(e) => {
                            e.stopPropagation()
                            showTooltip(e, group)
                          }}
                        >
                          {group.length}
                        </div>
                      )
                    })}
                  </div>

                  {/* External label — appears to the right of the bar */}
                  <div
                    className="absolute top-1.5 h-6 flex items-center pointer-events-none transition-opacity opacity-50 group-hover:opacity-100 z-10"
                    style={{ left: `${startPx + barPx + 8}px` }}
                  >
                    <span className="text-xs text-text-secondary font-medium whitespace-nowrap">{task.title}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {tooltip.visible && tooltip.task && (
        <GanttTooltip
          statusStyle={STATUS_STYLE}
          task={tooltip.task}
          changes={tooltip.changes}
          x={tooltip.x}
          y={tooltip.y}
        />
      )}
    </Card>
  )
}
