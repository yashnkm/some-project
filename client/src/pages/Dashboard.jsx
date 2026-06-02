import SignalForm from '../components/SignalForm';
import SignalTable from '../components/SignalTable';
import StatsBar from '../components/StatsBar';
import { useSignals } from '../hooks/useSignals';

// Derive status counts in a single pass.
function countByStatus(signals) {
  const counts = { total: 0, OPEN: 0, TARGET_HIT: 0, STOPLOSS_HIT: 0, EXPIRED: 0 };
  if (!signals) return counts;
  counts.total = signals.length;
  for (const s of signals) counts[s.status] = (counts[s.status] || 0) + 1;
  return counts;
}

function lastUpdatedLabel(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function Dashboard() {
  const { data: signals, isLoading, isError, error, isFetching, dataUpdatedAt } = useSignals();
  const counts = countByStatus(signals);

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="text-xl text-indigo-600">◎</span>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900">
                Signal<span className="text-indigo-600">Tracker</span>
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
                Live Binance Integration
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 sm:flex">
              <span className="h-2 w-2 animate-pulse-dot rounded-full bg-emerald-500" />
              <span className="font-mono text-xs font-semibold text-emerald-600">LIVE</span>
            </span>
            <span className="font-mono text-xs text-slate-400">
              {isFetching ? (
                <span className="text-indigo-600">syncing…</span>
              ) : (
                <>updated {lastUpdatedLabel(dataUpdatedAt)}</>
              )}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6">
        <StatsBar counts={counts} />

        <SignalForm />

        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="eyebrow">9.2 · Signal Dashboard</div>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">Tracked Signals</h2>
            </div>
            <span className="font-mono text-xs text-slate-400">auto-refresh · 15s</span>
          </div>

          {isLoading && <div className="card px-6 py-10 text-center text-slate-400">Loading…</div>}
          {isError && (
            <div className="card border-rose-200 px-6 py-6 text-center text-rose-600">
              Failed to load signals: {error.message}
              <div className="mt-1 text-xs text-slate-400">
                Is the API running at {import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000'}?
              </div>
            </div>
          )}
          {!isLoading && !isError && <SignalTable signals={signals} />}
        </section>

        <footer className="pt-2 text-center font-mono text-[11px] text-slate-400">
          KillShill Engineering Assignment · Trading Signal Tracker
        </footer>
      </main>
    </div>
  );
}
