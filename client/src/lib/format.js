// Pure display formatters. The backend already computes ROI and current price;
// these only handle presentation.

/** Format a number to a fixed 2dp string, or a dash when null/undefined. */
export function formatPrice(value) {
  if (value == null || Number.isNaN(value)) return '—';
  return Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 8,
  });
}

/** Format ROI to exactly 2dp with a sign, or a dash when null. */
export function formatRoi(value) {
  if (value == null || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

/**
 * Format milliseconds-until-expiry as a compact countdown (e.g. "1h 23m").
 * Returns "Expired" once the signal is past expiry.
 */
export function formatTimeRemaining(ms) {
  if (ms == null) return '—';
  if (ms <= 0) return 'Expired';

  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
