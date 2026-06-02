'use strict';

const service = require('./signal.service');

/**
 * Controllers translate HTTP <-> service calls only. No business logic, no
 * persistence. Validated/parsed input arrives on req.validated (see the
 * validate middleware). Errors are thrown and handled centrally.
 */

async function create(req, res) {
  const signal = await service.createSignal(req.validated);
  res.status(201).json(signal);
}

async function list(req, res) {
  const signals = await service.listSignals();
  res.json(signals);
}

async function getById(req, res) {
  const signal = await service.getSignalById(req.params.id);
  res.json(signal);
}

async function remove(req, res) {
  await service.deleteSignal(req.params.id);
  res.status(204).send();
}

async function getStatus(req, res) {
  const signal = await service.getSignalById(req.params.id);
  // Focused status view (the RECOMMENDED endpoint).
  res.json({
    id: signal.id,
    symbol: signal.symbol,
    status: signal.status,
    currentPrice: signal.currentPrice,
    roi: signal.roi,
    timeRemainingMs: signal.timeRemainingMs,
  });
}

module.exports = { create, list, getById, remove, getStatus };
