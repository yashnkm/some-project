'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { evaluateSignal, STATUS } = require('../src/services/evaluation/status-engine');

// Helper to build an OPEN signal with sensible defaults.
function buildSignal(overrides = {}) {
  const now = Date.now();
  return {
    direction: 'BUY',
    entryPrice: 100,
    stopLoss: 90,
    targetPrice: 110,
    entryTime: new Date(now - 60_000), // active 1 min ago
    expiryTime: new Date(now + 60 * 60_000), // expires in 1h
    status: STATUS.OPEN,
    ...overrides,
  };
}

const NOW = new Date();

test('BUY stays OPEN when price is between stop and target', () => {
  const result = evaluateSignal(buildSignal(), 105, NOW);
  assert.equal(result.status, STATUS.OPEN);
  assert.equal(result.changed, false);
});

test('BUY hits target when price >= targetPrice', () => {
  const result = evaluateSignal(buildSignal(), 110, NOW);
  assert.equal(result.status, STATUS.TARGET_HIT);
  assert.equal(result.changed, true);
  // ROI at target: (110-100)/100*100 = 10.00
  assert.equal(result.realizedRoi, 10);
});

test('BUY hits stop loss when price <= stopLoss', () => {
  const result = evaluateSignal(buildSignal(), 90, NOW);
  assert.equal(result.status, STATUS.STOPLOSS_HIT);
  // ROI at stop: (90-100)/100*100 = -10.00
  assert.equal(result.realizedRoi, -10);
});

test('SELL hits target when price <= targetPrice', () => {
  const signal = buildSignal({ direction: 'SELL', stopLoss: 110, targetPrice: 90 });
  const result = evaluateSignal(signal, 90, NOW);
  assert.equal(result.status, STATUS.TARGET_HIT);
  // SELL ROI at target: (100-90)/100*100 = 10.00
  assert.equal(result.realizedRoi, 10);
});

test('SELL hits stop loss when price >= stopLoss', () => {
  const signal = buildSignal({ direction: 'SELL', stopLoss: 110, targetPrice: 90 });
  const result = evaluateSignal(signal, 110, NOW);
  assert.equal(result.status, STATUS.STOPLOSS_HIT);
  // SELL ROI at stop: (100-110)/100*100 = -10.00
  assert.equal(result.realizedRoi, -10);
});

test('expiry takes precedence over a price that would hit target', () => {
  const signal = buildSignal({ expiryTime: new Date(NOW.getTime() - 1000) });
  const result = evaluateSignal(signal, 110, NOW); // price hit, but expired
  assert.equal(result.status, STATUS.EXPIRED);
  assert.equal(result.changed, true);
  // EXPIRED ROI uses the last observed price (110): 10.00
  assert.equal(result.realizedRoi, 10);
});

test('already-terminal signals are never re-evaluated', () => {
  const signal = buildSignal({ status: STATUS.EXPIRED });
  const result = evaluateSignal(signal, 110, NOW);
  assert.equal(result.status, STATUS.EXPIRED);
  assert.equal(result.changed, false);
});

test('signal whose entryTime is in the future stays OPEN and untracked', () => {
  const signal = buildSignal({
    entryTime: new Date(NOW.getTime() + 60_000),
    expiryTime: new Date(NOW.getTime() + 120_000),
  });
  const result = evaluateSignal(signal, 200, NOW); // even an absurd price
  assert.equal(result.status, STATUS.OPEN);
  assert.equal(result.changed, false);
});

test('missing price keeps the signal OPEN', () => {
  const result = evaluateSignal(buildSignal(), null, NOW);
  assert.equal(result.status, STATUS.OPEN);
  assert.equal(result.changed, false);
});
