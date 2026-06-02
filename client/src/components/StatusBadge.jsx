// Colored status pill with a leading dot (light theme).
// OPEN (indigo/active), TARGET_HIT (emerald), STOPLOSS_HIT (rose), EXPIRED (slate).

const STYLES = {
  OPEN: { wrap: 'border-indigo-200 bg-indigo-50 text-indigo-700', dot: 'bg-indigo-500' },
  TARGET_HIT: { wrap: 'border-emerald-200 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  STOPLOSS_HIT: { wrap: 'border-rose-200 bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
  EXPIRED: { wrap: 'border-slate-200 bg-slate-100 text-slate-500', dot: 'bg-slate-400' },
};

const LABELS = {
  OPEN: 'OPEN',
  TARGET_HIT: 'TARGET HIT',
  STOPLOSS_HIT: 'STOPLOSS HIT',
  EXPIRED: 'EXPIRED',
};

export default function StatusBadge({ status }) {
  const style = STYLES[status] || STYLES.EXPIRED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide ${style.wrap}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${style.dot} ${status === 'OPEN' ? 'animate-pulse-dot' : ''}`}
      />
      {LABELS[status] || status}
    </span>
  );
}
