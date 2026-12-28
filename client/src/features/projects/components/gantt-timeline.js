export const DAY_MS = 86400000

const CLOSED_STATUSES = ['DONE', 'CANCELLED']

export const isClosedStatus = (status) => CLOSED_STATUSES.includes(status)

// dueDate là ngày không kèm giờ, new Date('yyyy-MM-dd') sẽ hiểu là 0h UTC và lệch 7 tiếng.
export const getDeadlineMs = (dueDate) => {
  if (!dueDate) return null
  const [y, m, d] = dueDate.split('-').map(Number)
  return new Date(y, m - 1, d + 1).getTime()
}

/** Các đoạn trạng thái của một công việc theo đúng giờ ghi trong nhật ký, không kéo dài đoạn ngắn. */
export const buildTaskTimeline = (task, nowMs) => {
  const startMs = new Date(task.createdAt).setHours(0, 0, 0, 0)
  const deadlineMs = getDeadlineMs(task.dueDate)

  const changes = (task.activityLogs || [])
    .filter((log) => log.action === 'STATUS_CHANGE')
    .map((log) => ({
      id: log.id,
      from: log.details?.from || 'TODO',
      to: log.details?.to || task.status,
      atMs: Math.max(new Date(log.createdAt).getTime(), startMs),
    }))
    .sort((a, b) => a.atMs - b.atMs)

  const lastChange = changes.at(-1)
  const plannedEndMs = deadlineMs ?? startMs + 7 * DAY_MS

  let endMs = Math.max(plannedEndMs, nowMs)
  if (isClosedStatus(task.status)) {
    const completedMs = task.completedAt ? new Date(task.completedAt).getTime() : plannedEndMs
    endMs = Math.max(startMs, lastChange?.atMs ?? completedMs)
  }

  const segments = []
  let segmentStartMs = startMs
  changes.forEach((change) => {
    segments.push({ status: change.from, startMs: segmentStartMs, endMs: change.atMs })
    segmentStartMs = change.atMs
  })
  segments.push({ status: task.status, startMs: segmentStartMs, endMs })

  return { startMs, endMs, deadlineMs, segments: segments.filter((s) => s.endMs > s.startMs), changes }
}

/** Gộp các lần đổi cách nhau dưới minGapPx trên màn hình; phóng to thì khoảng cách tăng và cụm tự tách. */
export const groupCloseChanges = (changes, pxPerDay, minGapPx) => {
  const groups = []
  changes.forEach((change) => {
    const group = groups.at(-1)
    const gapPx = group ? ((change.atMs - group.at(-1).atMs) / DAY_MS) * pxPerDay : Infinity
    if (gapPx < minGapPx) group.push(change)
    else groups.push([change])
  })
  return groups.filter((group) => group.length > 1)
}
