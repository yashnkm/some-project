'use strict';

const prisma = require('../db/prisma');
const config = require('../config');
const binance = require('../services/binance/binance.client');
const priceCache = require('../services/binance/price-cache');
const { evaluateSignal } = require('../services/evaluation/status-engine');

/**
 * Background poller. On each tick it:
 *   1. Loads all OPEN signals.
 *   2. Fetches live prices for their distinct symbols (one batched request).
 *   3. Updates the shared price cache.
 *   4. Runs the pure status engine on each signal and persists any transition.
 *
 * Persistence is guarded with updateMany(where status = OPEN) so a terminal
 * status — especially EXPIRED — can never be overwritten, even under races.
 */

/** Convert a Prisma signal into the plain shape the status engine expects. */
function toEvaluatable(signal) {
  return {
    direction: signal.direction,
    entryPrice: Number(signal.entryPrice),
    stopLoss: Number(signal.stopLoss),
    targetPrice: Number(signal.targetPrice),
    entryTime: signal.entryTime,
    expiryTime: signal.expiryTime,
    status: signal.status,
  };
}

/**
 * Run a single evaluation tick. Exported so it can be triggered/tested
 * independently of the timer.
 */
async function runEvaluationTick() {
  const now = new Date();
  const openSignals = await prisma.signal.findMany({ where: { status: 'OPEN' } });
  if (openSignals.length === 0) return;

  // Fetch prices for the distinct symbols. Tolerate Binance failures: the
  // engine simply keeps signals OPEN when no price is available.
  const symbols = [...new Set(openSignals.map((s) => s.symbol))];
  try {
    const prices = await binance.fetchPrices(symbols);
    priceCache.setMany(prices, now);
  } catch (err) {
    console.error('[poller] failed to fetch Binance prices:', err.message);
  }

  for (const signal of openSignals) {
    const price = priceCache.getPrice(signal.symbol);
    const result = evaluateSignal(toEvaluatable(signal), price, now);
    if (!result.changed) continue;

    await prisma.signal.updateMany({
      where: { id: signal.id, status: 'OPEN' }, // guard: only resolve once
      data: {
        status: result.status,
        realizedRoi: result.realizedRoi,
        resolvedAt: now,
      },
    });
    console.log(`[poller] ${signal.symbol} ${signal.id} -> ${result.status}`);
  }
}

let timer = null;

function startPoller() {
  if (timer) return;
  // Run once immediately so state is fresh on boot, then on the interval.
  runEvaluationTick().catch((err) => console.error('[poller] tick error:', err));
  timer = setInterval(() => {
    runEvaluationTick().catch((err) => console.error('[poller] tick error:', err));
  }, config.pollIntervalMs);
  console.log(`[poller] started, interval ${config.pollIntervalMs}ms`);
}

function stopPoller() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

module.exports = { runEvaluationTick, startPoller, stopPoller };
