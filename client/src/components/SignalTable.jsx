import StatusBadge from './StatusBadge';
import { useDeleteSignal } from '../hooks/useSignals';
import { formatPrice, formatRoi, formatTimeRemaining } from '../lib/format';

const TH = 'px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400 font-mono';
const TD = 'px-4 py-3 text-sm whitespace-nowrap';

function RoiCell({ value }) {
  if (value == null) return <span className="text-slate-400">—</span>;
  const color = value > 0 ? 'text-emerald-600' : value < 0 ? 'text-rose-600' : 'text-slate-600';
  return <span className={`num font-medium ${color}`}>{formatRoi(value)}</span>;
}

function DirectionTag({ direction }) {
  const isBuy = direction === 'BUY';
  return (
    <span
      className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${
        isBuy ? 'text-emerald-600' : 'text-rose-600'
      }`}
    >
      <span aria-hidden>{isBuy ? '▲' : '▼'}</span>
      {direction}
    </span>
  );
}

export default function SignalTable({ signals }) {
  const deleteSignal = useDeleteSignal();

  if (!signals || signals.length === 0) {
    return (
      <div className="card flex flex-col items-center justify-center gap-2 px-8 py-16 text-center">
        <div className="text-3xl text-indigo-300">◎</div>
        <p className="text-slate-600">No signals yet</p>
        <p className="text-sm text-slate-400">Create one above to start tracking live prices.</p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className={TH}>Symbol</th>
              <th className={TH}>Direction</th>
              <th className={`${TH} text-right`}>Entry</th>
              <th className={`${TH} text-right`}>Target</th>
              <th className={`${TH} text-right`}>Stop Loss</th>
              <th className={`${TH} text-right`}>Current</th>
              <th className={TH}>Status</th>
              <th className={`${TH} text-right`}>ROI %</th>
              <th className={TH}>Time Left</th>
              <th className={TH} />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {signals.map((s) => (
              <tr key={s.id} className="transition-colors hover:bg-indigo-50/40">
                <td className={`${TD} font-semibold text-slate-900`}>{s.symbol}</td>
                <td className={TD}>
                  <DirectionTag direction={s.direction} />
                </td>
                <td className={`${TD} num text-right text-slate-600`}>{formatPrice(s.entryPrice)}</td>
                <td className={`${TD} num text-right text-slate-500`}>{formatPrice(s.targetPrice)}</td>
                <td className={`${TD} num text-right text-slate-500`}>{formatPrice(s.stopLoss)}</td>
                <td className={`${TD} num text-right font-semibold text-slate-900`}>
                  {formatPrice(s.currentPrice)}
                </td>
                <td className={TD}>
                  <StatusBadge status={s.status} />
                </td>
                <td className={`${TD} text-right`}>
                  <RoiCell value={s.roi} />
                </td>
                <td className={`${TD} num text-slate-500`}>
                  {s.status === 'OPEN' ? formatTimeRemaining(s.timeRemainingMs) : '—'}
                </td>
                <td className={`${TD} text-right`}>
                  <button
                    onClick={() => deleteSignal.mutate(s.id)}
                    disabled={deleteSignal.isPending}
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 disabled:opacity-50"
                    title="Delete signal"
                    aria-label="Delete signal"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
