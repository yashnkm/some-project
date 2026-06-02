'use strict';

const config = require('../../config');

/**
 * Thin client over the Binance public REST API. No API key required for price
 * data. Uses the global fetch (Node 18+).
 *
 * Docs: https://binance-docs.github.io/apidocs/spot/en/#symbol-price-ticker
 */

/**
 * Fetch the latest price for a set of symbols in a single batched request.
 *
 * @param {string[]} symbols e.g. ['BTCUSDT', 'ETHUSDT']
 * @returns {Promise<Map<string, number>>} symbol -> price
 */
async function fetchPrices(symbols) {
  const result = new Map();
  if (!symbols || symbols.length === 0) return result;

  // Binance accepts a JSON-encoded array of symbols on the ticker endpoint.
  const encoded = encodeURIComponent(JSON.stringify(symbols));
  const url = `${config.binance.baseUrl}/api/v3/ticker/price?symbols=${encoded}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Binance responded ${res.status} ${res.statusText}`);
  }

  const data = await res.json(); // [{ symbol, price }, ...]
  for (const { symbol, price } of data) {
    result.set(symbol, Number(price));
  }
  return result;
}

/**
 * Check that a symbol is a valid, tradable pair on Binance. Used to reject
 * unknown trading pairs at signal-creation time.
 *
 * @param {string} symbol
 * @returns {Promise<boolean>}
 */
async function symbolExists(symbol) {
  const url = `${config.binance.baseUrl}/api/v3/ticker/price?symbol=${encodeURIComponent(symbol)}`;
  const res = await fetch(url);
  return res.ok; // Binance returns 400 for an unknown symbol
}

module.exports = { fetchPrices, symbolExists };
