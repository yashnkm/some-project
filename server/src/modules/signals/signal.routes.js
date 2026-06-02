'use strict';

const express = require('express');
const controller = require('./signal.controller');
const { validateBody } = require('../../middleware/validate');
const { asyncHandler } = require('../../middleware/async-handler');
const { createSignalSchema } = require('./signal.validation');

const router = express.Router();

// POST   /api/signals          create a signal
router.post('/', validateBody(createSignalSchema), asyncHandler(controller.create));

// GET    /api/signals          list all signals
router.get('/', asyncHandler(controller.list));

// GET    /api/signals/:id      get one signal
router.get('/:id', asyncHandler(controller.getById));

// GET    /api/signals/:id/status   focused live status (RECOMMENDED)
router.get('/:id/status', asyncHandler(controller.getStatus));

// DELETE /api/signals/:id      delete a signal
router.delete('/:id', asyncHandler(controller.remove));

module.exports = router;
