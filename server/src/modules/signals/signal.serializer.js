'use strict';

const priceCache = require('../../services/binance/price-cache');
const { computeRoi, roundRoi } = require('../../utils/roi');

/**
 * Convert a Prisma Signal row into the API response shape.
 *
 * Adds live, non-persisted fields the dashboard needs:
 *   - currentPrice: latest cached Binance price (null if unknown)
 *   - roi: realizedRoi for terminal signals, else live unrealized ROI
 *   - timeRemainingMs: ms until expiry (0 once past expiry)
 *
 * @param {import('@prisma/client').Signal} signal
 * @param {Date} now
 */
function serializeSignal(signal, now) {
  const entryPrice = Number(signal.entryPrice);
  const currentPrice = priceCache.getPrice(signal.symbol);
  const isTerminal = signal.status !== 'OPEN';

  let roi = null;
  if (isTerminal) {
    roi = signal.realizedRoi != null ? Number(signal.realizedRoi) : null;
  } else if (currentPrice != null) {
    roi = roundRoi(computeRoi(signal.direction, entryPrice, currentPrice));
  }

  const timeRemainingMs = Math.max(0, signal.expiryTime.getTime() - now.getTime());

  return {
    id: signal.id,
    symbol: signal.symbol,
    direction: signal.direction,
    entryPrice,
    stopLoss: Number(signal.stopLoss),
    targetPrice: Number(signal.targetPrice),
    entryTime: signal.entryTime.toISOString(),
    expiryTime: signal.expiryTime.toISOString(),
    status: signal.status,
    realizedRoi: signal.realizedRoi != null ? Number(signal.realizedRoi) : null,
    resolvedAt: signal.resolvedAt ? signal.resolvedAt.toISOString() : null,
    createdAt: signal.createdAt.toISOString(),
    // Live, computed fields:
    currentPrice,
    roi,
    timeRemainingMs,
  };
}

module.exports = { serializeSignal };
