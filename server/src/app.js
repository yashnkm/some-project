'use strict';

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const config = require('./config');
const signalRoutes = require('./modules/signals/signal.routes');
const { notFoundHandler, errorHandler } = require('./middleware/error-handler');

/**
 * Builds and configures the Express app. Kept separate from server startup so
 * it can be imported in tests without binding a port.
 */
function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json());
  app.use(morgan('dev'));

  // Health check.
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // Feature routes.
  app.use('/api/signals', signalRoutes);

  // 404 + central error handling (must be registered last).
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
