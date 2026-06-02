'use strict';

const { computeRoi, roundRoi } = require('../../utils/roi');

/**
 * The status engine is PURE: no database, no network, no clock of its own.
 * Given a signal, a live price, and the current time, it decides the signal's
 * resolution. This is the core business logic and is unit-tested in isolation.
 *
 * Status values: OPEN | TARGET_HIT | STOPLOSS_HIT | EXPIRED (terminal once set).
 *
 * Evaluation rules for an OPEN signal:
 *   1. Expiry takes precedence. If now >= expiryTime the signal EXPIRES,
 *      regardless of the current price. (A price tick observed after expiry
 *      must never resolve the signal — this honours "expired signals must
 *      never change status later".)
 *   2. Otherwise evaluate the live price against the direction:
 *        BUY  -> current >= target   => TARGET_HIT
 *                current <= stopLoss  => STOPLOSS_HIT
 *        SELL -> current <= target   => TARGET_HIT
 *                current >= stopLoss  => STOPLOSS_HIT
 *      Validation guarantees target and stopLoss sit on opposite sides of
 *      entry, so at most one of these can be true at a given price.
 *   3. Otherwise it stays OPEN.
 *
 * realizedRoi is computed only on resolution, at the price that resolved it:
 *   TARGET_HIT   -> at targetPrice
 *   STOPLOSS_HIT -> at stopLoss
 *   EXPIRED      -> at the last observed price (currentPrice)
 */

const STATUS = Object.freeze({
  OPEN: 'OPEN',
  TARGET_HIT: 'TARGET_HIT',
  STOPLOSS_HIT: 'STOPLOSS_HIT',
  EXPIRED: 'EXPIRED',
});

/**
 * @typedef {Object} EvaluatableSignal
 * @property {'BUY'|'SELL'} direction
 * @property {number} entryPrice
 * @property {number} stopLoss
 * @property {number} targetPrice
 * @property {Date} entryTime
 * @property {Date} expiryTime
 * @property {string} status
 */

/**
 * @typedef {Object} Evaluation
 * @property {string} status           the resulting status
 * @property {boolean} changed         whether status transitioned this tick
 * @property {number|null} realizedRoi 2dp ROI if resolved, else null
 */

/**
 * Evaluate a single signal.
 *
 * @param {EvaluatableSignal} signal
 * @param {number|null} currentPrice  live price, or null if unavailable
 * @param {Date} now                  evaluation timestamp
 * @returns {Evaluation}
 */
function evaluateSignal(signal, currentPrice, now) {
  // Terminal states are immutable. Never re-evaluate a resolved signal.
  if (signal.status !== STATUS.OPEN) {
    return { status: signal.status, changed: false, realizedRoi: null };
  }

  // Rule 1: expiry precedence.
  if (now.getTime() >= signal.expiryTime.getTime()) {
    const roi =
      currentPrice == null
        ? null
        : roundRoi(computeRoi(signal.direction, signal.entryPrice, currentPrice));
    return { status: STATUS.EXPIRED, changed: true, realizedRoi: roi };
  }

  // Not yet active: entryTime is in the future. Hold as OPEN, do not track.
  if (now.getTime() < signal.entryTime.getTime()) {
    return { status: STATUS.OPEN, changed: false, realizedRoi: null };
  }

  // No price this tick (e.g. Binance unreachable): cannot evaluate, stay OPEN.
  if (currentPrice == null) {
    return { status: STATUS.OPEN, changed: false, realizedRoi: null };
  }

  // Rule 2: direction-aware price checks.
  const hitTarget =
    signal.direction === 'BUY'
      ? currentPrice >= signal.targetPrice
      : currentPrice <= signal.targetPrice;

  if (hitTarget) {
    return {
      status: STATUS.TARGET_HIT,
      changed: true,
      realizedRoi: roundRoi(
        computeRoi(signal.direction, signal.entryPrice, signal.targetPrice)
      ),
    };
  }

  const hitStop =
    signal.direction === 'BUY'
      ? currentPrice <= signal.stopLoss
      : currentPrice >= signal.stopLoss;

  if (hitStop) {
    return {
      status: STATUS.STOPLOSS_HIT,
      changed: true,
      realizedRoi: roundRoi(
        computeRoi(signal.direction, signal.entryPrice, signal.stopLoss)
      ),
    };
  }

  // Rule 3: still open.
  return { status: STATUS.OPEN, changed: false, realizedRoi: null };
}

module.exports = { evaluateSignal, STATUS };
