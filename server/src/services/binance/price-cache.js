'use strict';

/**
 * In-memory cache of the latest known price per symbol. The poller writes to it
 * each tick; the API reads from it to serve current prices and live ROI without
 * hitting Binance on every request. If Binance is briefly unreachable, the last
 * known price remains available.
 */
class PriceCache {
  constructor() {
    /** @type {Map<string, { price: number, updatedAt: Date }>} */
    this._prices = new Map();
  }

  /**
   * @param {Map<string, number>} priceMap symbol -> price
   * @param {Date} now
   */
  setMany(priceMap, now) {
    for (const [symbol, price] of priceMap) {
      this._prices.set(symbol, { price, updatedAt: now });
    }
  }

  /**
   * @param {string} symbol
   * @returns {number|null}
   */
  getPrice(symbol) {
    const entry = this._prices.get(symbol);
    return entry ? entry.price : null;
  }

  /**
   * @param {string} symbol
   * @returns {{ price: number, updatedAt: Date }|null}
   */
  getEntry(symbol) {
    return this._prices.get(symbol) || null;
  }
}

// Shared singleton instance.
module.exports = new PriceCache();
