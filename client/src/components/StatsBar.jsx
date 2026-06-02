// At-a-glance counts derived from the signal list. Pure presentation — counts
// are computed in the parent and passed in.

const ITEMS = [
  { key: 'total', label: 'Total', accent: 'text-slate-900' },
  { key: 'OPEN', label: 'Open', accent: 'text-indigo-600' },
  { key: 'TARGET_HIT', label: 'Target Hit', accent: 'text-emerald-600' },
  { key: 'STOPLOSS_HIT', label: 'Stoploss Hit', accent: 'text-rose-600' },
  { key: 'EXPIRED', label: 'Expired', accent: 'text-slate-500' },
];

export default function StatsBar({ counts }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {ITEMS.map((item) => (
        <div key={item.key} className="card px-4 py-3">
          <div className="eyebrow text-slate-400">{item.label}</div>
          <div className={`mt-1 num text-2xl font-semibold ${item.accent}`}>
            {counts[item.key] ?? 0}
          </div>
        </div>
      ))}
    </div>
  );
}
