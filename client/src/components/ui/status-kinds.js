import {
  Ban, ChevronDown, ChevronsUp, ChevronUp, Circle, CircleAlert, CircleCheck, CircleDashed, CircleX, Clock, Equal, Eye, EyeOff,
  History, Hourglass, Lock, PencilLine, RotateCcw, Send, UserCheck,
} from 'lucide-react';

// Năm nhóm màu, mỗi màu một ý nghĩa trên toàn hệ thống (DESIGN.md mục 6.4).
// color: chữ và icon. bg: nền nhãn. fill: mảng màu trong Gantt và biểu đồ, để biểu đồ luôn khớp với nhãn.
const IDLE = { color: 'text-text-secondary', bg: 'bg-neutral-soft', fill: 'var(--border-strong)' };
const CLOSED = { color: 'text-text-secondary', bg: 'bg-neutral-soft', fill: 'var(--border-input)' };
const RUNNING = { color: 'text-info', bg: 'bg-info-soft', fill: 'var(--info)' };
const PENDING = { color: 'text-warning', bg: 'bg-warning-soft', fill: 'var(--warning)' };
const SUCCESS = { color: 'text-success', bg: 'bg-success-soft', fill: 'var(--success)' };
const DANGER = { color: 'text-danger', bg: 'bg-danger-soft', fill: 'var(--danger)' };

export const STATUS_KINDS = {
  todo: { icon: Circle, ...IDLE },
  draft: { icon: PencilLine, ...IDLE },
  superseded: { icon: History, ...CLOSED },
  cancelled: { icon: CircleX, ...CLOSED },
  hidden: { icon: EyeOff, ...CLOSED },
  progress: { icon: Clock, ...RUNNING },
  sent: { icon: Send, ...RUNNING },
  returned: { icon: RotateCcw, ...RUNNING },
  partial: { icon: CircleDashed, ...RUNNING },
  visible: { icon: Eye, ...RUNNING },
  waiting: { icon: Hourglass, ...PENDING },
  due: { icon: CircleAlert, ...PENDING },
  done: { icon: CircleCheck, ...SUCCESS },
  // Hầu hết tài khoản đều đang hoạt động: để xám cho tài khoản bị khóa nổi lên.
  active: { icon: UserCheck, ...CLOSED },
  redo: { icon: RotateCcw, ...DANGER },
  rejected: { icon: Ban, ...DANGER },
  locked: { icon: Lock, ...DANGER },
};

// Độ ưu tiên: chỉ hai mức cao có màu, để việc gấp nổi lên giữa bảng.
export const PRIORITY_KINDS = {
  URGENT: { icon: ChevronsUp, color: DANGER.color },
  HIGH: { icon: ChevronUp, color: PENDING.color },
  MEDIUM: { icon: Equal, color: 'text-text-secondary' },
  LOW: { icon: ChevronDown, color: 'text-text-tertiary' },
};
