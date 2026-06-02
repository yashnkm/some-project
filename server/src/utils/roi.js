'use strict';

/**
 * ROI helpers. All inputs are plain numbers; callers convert Prisma Decimals
 * with Number() / .toNumber() before passing in. ROI is a percentage.
 *
 *   BUY  ROI = (current - entry) / entry * 100
 *   SELL ROI = (entry - current) / entry * 100
 */

/**
 * @param {'BUY'|'SELL'} direction
 * @param {number} entryPrice
 * @param {number} currentPrice
 * @returns {number} ROI percentage (unrounded)
 */
function computeRoi(direction, entryPrice, currentPrice) {
  if (!entryPrice || entryPrice <= 0) return 0;
  const raw =
    direction === 'BUY'
      ? (currentPrice - entryPrice) / entryPrice
      : (entryPrice - currentPrice) / entryPrice;
  return raw * 100;
}

/**
 * Round to 2 decimal places for display/storage.
 * @param {number} value
 * @returns {number}
 */
function roundRoi(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

module.exports = { computeRoi, roundRoi };
