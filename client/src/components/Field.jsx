// Reusable labeled input with optional hint and inline error text. Keeps the
// form markup DRY and consistent across all fields.

export default function Field({ label, error, hint, children }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        {hint && <span className="font-mono text-[10px] text-slate-400">{hint}</span>}
      </span>
      {children}
      {error && <span className="text-xs text-rose-500">{error}</span>}
    </label>
  );
}
