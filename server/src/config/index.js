'use strict';

require('dotenv').config();

/**
 * Centralised, validated configuration. Reading env vars in one place keeps
 * the rest of the codebase free of `process.env` access and fails fast on
 * misconfiguration.
 */
function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const config = {
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl: required('DATABASE_URL'),
  binance: {
    baseUrl: process.env.BINANCE_BASE_URL || 'https://api.binance.com',
  },
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS || 10000),
};

module.exports = config;
