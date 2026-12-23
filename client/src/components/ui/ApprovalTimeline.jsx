import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { formatDateTimeVN } from '../../lib/format';
import { STATUS_KINDS } from './status-kinds';

/**
 * Lịch sử duyệt (DESIGN.md mục 6.7): ai, làm gì, lúc nào, ghi chú. Mới nhất ở trên.
 * items: [{ id, actor, role?, action, kind?, at, note? }]
 */
export default function ApprovalTimeline({ items = [], title = 'Lịch sử duyệt', className = '' }) {
  const sorted = [...items].sort((a, b) => new Date(b.at) - new Date(a.at));

  return (
    <section className={className} aria-label={title}>
      <h3 className="mb-3 text-sm font-semibold text-text">{title}</h3>
      {sorted.length === 0 ? (
        <p className="text-sm text-text-secondary">Chưa có thao tác nào.</p>
      ) : (
        <ol className="flex flex-col">
          {sorted.map((item, index) => {
            const { icon: Icon, color } = STATUS_KINDS[item.kind] ?? STATUS_KINDS.todo;
            const last = index === sorted.length - 1;
            return (
              <li key={item.id ?? index} className="relative flex gap-3 pb-4 last:pb-0">
                {!last && <span aria-hidden="true" className="absolute top-6 bottom-0 left-2 w-px -translate-x-1/2 bg-border" />}
                <Icon size={16} strokeWidth={1.75} aria-hidden="true" className={`mt-0.5 shrink-0 ${color}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-text">
                    <span className="font-medium">{item.actor}</span>
                    {item.role && <span className="text-text-secondary"> · {item.role}</span>}{' '}
                    <span className="text-text-secondary">{item.action}</span>
                  </p>
                  <time
                    dateTime={new Date(item.at).toISOString()}
                    title={formatDateTimeVN(item.at)}
                    className="text-xs text-text-secondary"
                  >
                    {formatDistanceToNow(new Date(item.at), { addSuffix: true, locale: vi })}
                  </time>
                  {item.note && (
                    <p className="mt-1.5 rounded-md bg-subtle px-3 py-2 text-sm whitespace-pre-line text-text">
                      {item.note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
