import { motion } from 'framer-motion';
import { cn } from '../../utils/utils';

export function PanelCard({ title, subtitle, icon: Icon, action, children, className }) {
  return (
    <section className={cn('bg-card border border-border rounded-xl p-5 shadow-xs', className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {Icon && (
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-foreground truncate">{title}</h3>
              {subtitle && <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatRow({ children, className }) {
  return (
    <div className={cn('grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3', className)}>
      {children}
    </div>
  );
}

export function StatChip({ label, value, tone = 'text-foreground' }) {
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn('text-base font-bold mt-0.5', tone)}>{value}</p>
    </div>
  );
}

export function Badge({ tone, children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider',
        tone,
        className
      )}
    >
      {children}
    </span>
  );
}

export function MeterBar({ pct, barClass = 'bg-primary', markerPct = null }) {
  return (
    <div className="relative h-1.5 w-full rounded-full bg-muted overflow-hidden">
      <div
        className={cn('absolute inset-y-0 left-0 rounded-full transition-all', barClass)}
        style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
      />
      {markerPct !== null && markerPct > 0 && markerPct < 100 && (
        <div
          className="absolute inset-y-0 w-px bg-foreground/40"
          style={{ left: `${Math.min(100, markerPct)}%` }}
        />
      )}
    </div>
  );
}

export function PanelLoading({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 min-h-[220px]">
      <div className="w-7 h-7 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-xs text-muted-foreground animate-pulse">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center p-8 border border-border border-dashed rounded-xl min-h-[160px] gap-2.5">
      {Icon && <Icon className="w-6 h-6 text-muted-foreground" />}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {hint && <p className="text-xs text-muted-foreground max-w-md">{hint}</p>}
      {action}
    </div>
  );
}

export function SegmentedControl({ options, value, onChange, layoutId }) {
  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-muted border border-border">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-md bg-card border border-border shadow-xs"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Th({ children, className }) {
  return (
    <th
      className={cn(
        'text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 py-2 whitespace-nowrap',
        className
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }) {
  return <td className={cn('px-3 py-2.5 align-middle text-xs', className)}>{children}</td>;
}
