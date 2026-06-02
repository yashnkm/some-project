import { useState } from 'react';
import Field from './Field';
import { useCreateSignal } from '../hooks/useSignals';

const INPUT =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 ' +
  'font-mono outline-none transition-colors placeholder:text-slate-400 ' +
  'focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

// datetime-local needs "YYYY-MM-DDTHH:mm" in local time.
function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function defaultForm() {
  const now = new Date();
  const expiry = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return {
    symbol: 'BTCUSDT',
    direction: 'BUY',
    entryPrice: '',
    stopLoss: '',
    targetPrice: '',
    entryTime: toLocalInput(now),
    expiryTime: toLocalInput(expiry),
  };
}

// Client-side mirror of the backend validation, for instant feedback. The
// backend remains the source of truth and its errors are merged in on submit.
function validate(form) {
  const errors = {};
  const entry = Number(form.entryPrice);
  const stop = Number(form.stopLoss);
  const target = Number(form.targetPrice);

  if (!form.symbol.trim()) errors.symbol = 'Symbol is required';
  if (!(entry > 0)) errors.entryPrice = 'Entry price must be greater than 0';
  if (!(stop > 0)) errors.stopLoss = 'Stop loss must be greater than 0';
  if (!(target > 0)) errors.targetPrice = 'Target price must be greater than 0';

  if (entry > 0 && stop > 0 && target > 0) {
    if (form.direction === 'BUY') {
      if (!(stop < entry)) errors.stopLoss = 'For BUY, stop loss must be below entry';
      if (!(target > entry)) errors.targetPrice = 'For BUY, target must be above entry';
    } else {
      if (!(stop > entry)) errors.stopLoss = 'For SELL, stop loss must be above entry';
      if (!(target < entry)) errors.targetPrice = 'For SELL, target must be below entry';
    }
  }

  const entryTime = new Date(form.entryTime);
  const expiryTime = new Date(form.expiryTime);
  if (!(expiryTime > entryTime)) errors.expiryTime = 'Expiry must be after entry';
  if (entryTime.getTime() < Date.now() - 24 * 60 * 60 * 1000) {
    errors.entryTime = 'Entry cannot be more than 24h in the past';
  }

  return errors;
}

export default function SignalForm() {
  const [form, setForm] = useState(defaultForm);
  const [errors, setErrors] = useState({});
  const [justCreated, setJustCreated] = useState(false);
  const createSignal = useCreateSignal();

  const update = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    setJustCreated(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const clientErrors = validate(form);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    const payload = {
      symbol: form.symbol.trim().toUpperCase(),
      direction: form.direction,
      entryPrice: Number(form.entryPrice),
      stopLoss: Number(form.stopLoss),
      targetPrice: Number(form.targetPrice),
      entryTime: new Date(form.entryTime).toISOString(),
      expiryTime: new Date(form.expiryTime).toISOString(),
    };

    createSignal.mutate(payload, {
      onSuccess: () => {
        setForm(defaultForm());
        setErrors({});
        setJustCreated(true);
      },
      onError: (err) => {
        if (err.details) {
          const serverErrors = {};
          for (const { field, message } of err.details) serverErrors[field] = message;
          setErrors(serverErrors);
        }
      },
    });
  };

  const isBuy = form.direction === 'BUY';

  return (
    <form onSubmit={handleSubmit} className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="eyebrow">3.1 · Signal Creation</div>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">Create Trading Signal</h2>
        </div>
        {/* Direction toggle */}
        <div className="flex overflow-hidden rounded-lg border border-slate-300 text-xs font-semibold">
          {['BUY', 'SELL'].map((dir) => {
            const active = form.direction === dir;
            const activeCls = dir === 'BUY' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white';
            return (
              <button
                key={dir}
                type="button"
                onClick={() => setForm((f) => ({ ...f, direction: dir }))}
                className={`px-4 py-1.5 font-mono transition-colors ${
                  active ? activeCls : 'bg-white text-slate-500 hover:bg-slate-50'
                }`}
              >
                {dir}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Trading Pair" error={errors.symbol}>
          <input
            className={INPUT}
            value={form.symbol}
            onChange={update('symbol')}
            placeholder="BTCUSDT"
          />
        </Field>

        <Field label="Entry Price" error={errors.entryPrice}>
          <input
            className={INPUT}
            type="number"
            step="any"
            value={form.entryPrice}
            onChange={update('entryPrice')}
            placeholder="65000"
          />
        </Field>

        <Field
          label="Target Price"
          error={errors.targetPrice}
          hint={isBuy ? 'above entry' : 'below entry'}
        >
          <input
            className={INPUT}
            type="number"
            step="any"
            value={form.targetPrice}
            onChange={update('targetPrice')}
            placeholder="68000"
          />
        </Field>

        <Field
          label="Stop Loss"
          error={errors.stopLoss}
          hint={isBuy ? 'below entry' : 'above entry'}
        >
          <input
            className={INPUT}
            type="number"
            step="any"
            value={form.stopLoss}
            onChange={update('stopLoss')}
            placeholder="63000"
          />
        </Field>

        <Field label="Entry Date & Time" error={errors.entryTime}>
          <input
            className={INPUT}
            type="datetime-local"
            value={form.entryTime}
            onChange={update('entryTime')}
          />
        </Field>

        <Field label="Expiry Date & Time" error={errors.expiryTime}>
          <input
            className={INPUT}
            type="datetime-local"
            value={form.expiryTime}
            onChange={update('expiryTime')}
          />
        </Field>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <button
          type="submit"
          disabled={createSignal.isPending}
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
        >
          {createSignal.isPending ? 'Creating…' : 'Create Signal'}
        </button>

        {justCreated && <span className="text-sm text-emerald-600">✓ Signal created</span>}
        {createSignal.isError && !createSignal.error?.details && (
          <span className="text-sm text-rose-500">{createSignal.error.message}</span>
        )}
      </div>
    </form>
  );
}
