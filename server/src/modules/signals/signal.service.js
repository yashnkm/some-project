'use strict';

const prisma = require('../../db/prisma');
const binance = require('../../services/binance/binance.client');
const { serializeSignal } = require('./signal.serializer');
const { notFound, badRequest } = require('../../utils/http-error');

/**
 * Signal service: owns persistence and orchestration for signals. Controllers
 * call into this layer; it never touches req/res. Business decisions about
 * status live in the pure status engine, not here.
 */

/**
 * Create a signal. Input is already structurally validated by the route's
 * validation middleware. We additionally reject trading pairs Binance does not
 * recognise — but only when Binance is reachable, so an outage never blocks
 * creation.
 *
 * @param {object} data validated payload
 */
async function createSignal(data) {
  try {
    const exists = await binance.symbolExists(data.symbol);
    if (!exists) {
      throw badRequest(`Unknown trading pair: ${data.symbol}`);
    }
  } catch (err) {
    // Re-throw our own validation error; swallow infra/network errors.
    if (err.statusCode === 400) throw err;
  }

  const created = await prisma.signal.create({
    data: {
      symbol: data.symbol,
      direction: data.direction,
      entryPrice: data.entryPrice,
      stopLoss: data.stopLoss,
      targetPrice: data.targetPrice,
      entryTime: data.entryTime,
      expiryTime: data.expiryTime,
    },
  });

  return serializeSignal(created, new Date());
}

/**
 * List all signals, newest first.
 */
async function listSignals() {
  const signals = await prisma.signal.findMany({
    orderBy: { createdAt: 'desc' },
  });
  const now = new Date();
  return signals.map((s) => serializeSignal(s, now));
}

/**
 * Fetch a single signal by id, or throw 404.
 * @param {string} id
 */
async function getSignalById(id) {
  const signal = await prisma.signal.findUnique({ where: { id } });
  if (!signal) throw notFound(`Signal ${id} not found`);
  return serializeSignal(signal, new Date());
}

/**
 * Delete a signal by id, or throw 404.
 * @param {string} id
 */
async function deleteSignal(id) {
  const existing = await prisma.signal.findUnique({ where: { id } });
  if (!existing) throw notFound(`Signal ${id} not found`);
  await prisma.signal.delete({ where: { id } });
}

module.exports = {
  createSignal,
  listSignals,
  getSignalById,
  deleteSignal,
};
