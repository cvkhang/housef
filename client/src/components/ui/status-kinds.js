import {
  Ban, Circle, CircleAlert, CircleCheck, CircleDashed, CircleX, Clock, Eye, EyeOff,
  History, Hourglass, Lock, PencilLine, RotateCcw, Send, UserCheck,
} from 'lucide-react';

const NEUTRAL = 'text-text-secondary';
const MUTED = 'text-text-tertiary';
const SUCCESS = 'text-success';
const WARNING = 'text-warning';
const DANGER = 'text-danger';

// Loại trạng thái (DESIGN.md mục 6.4). Icon phân biệt trạng thái; màu chỉ nói mức cần chú ý,
// nên nhiều loại dùng chung màu xám và không loại nào có màu riêng.
export const STATUS_KINDS = {
  todo: { icon: Circle, color: MUTED },
  draft: { icon: PencilLine, color: MUTED },
  superseded: { icon: History, color: MUTED },
  progress: { icon: Clock, color: NEUTRAL },
  waiting: { icon: Hourglass, color: NEUTRAL },
  sent: { icon: Send, color: NEUTRAL },
  returned: { icon: RotateCcw, color: NEUTRAL },
  rejected: { icon: Ban, color: NEUTRAL },
  cancelled: { icon: CircleX, color: NEUTRAL },
  active: { icon: UserCheck, color: NEUTRAL },
  locked: { icon: Lock, color: NEUTRAL },
  visible: { icon: Eye, color: NEUTRAL },
  hidden: { icon: EyeOff, color: NEUTRAL },
  done: { icon: CircleCheck, color: SUCCESS },
  partial: { icon: CircleDashed, color: WARNING },
  due: { icon: CircleAlert, color: WARNING },
  redo: { icon: RotateCcw, color: DANGER },
};
