// Nhãn chung (không phải trạng thái). Trạng thái dùng StatusLabel.
const VARIANTS = {
  default: 'bg-subtle text-text-secondary',
  primary: 'bg-brand-soft text-brand-text',
  outline: 'border border-border-strong text-text-secondary',
};

export default function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span
      className={`inline-flex h-5.5 items-center gap-1 rounded-sm px-2 text-xs font-medium whitespace-nowrap ${VARIANTS[variant] ?? VARIANTS.default} ${className}`}
    >
      {children}
    </span>
  );
}
