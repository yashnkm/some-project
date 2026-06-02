'use strict';

const { z } = require('zod');

// Maximum age allowed for a backdated signal. The brief requires "historical
// signal support (entry up to 24 hrs in the past)".
const MAX_BACKDATE_MS = 24 * 60 * 60 * 1000;

/**
 * Base shape + field-level validation. Cross-field, direction-aware rules are
 * applied in superRefine so each violation maps to a specific field/message.
 *
 * z.coerce is used so numeric strings ("65000.5") and ISO date strings are
 * accepted from JSON request bodies.
 */
const createSignalSchema = z
  .object({
    symbol: z
      .string()
      .trim()
      .min(1, 'symbol is required')
      .max(20, 'symbol is too long')
      .transform((s) => s.toUpperCase()),
    direction: z.enum(['BUY', 'SELL'], {
      errorMap: () => ({ message: 'direction must be BUY or SELL' }),
    }),
    entryPrice: z.coerce.number().positive('entryPrice must be greater than 0'),
    stopLoss: z.coerce.number().positive('stopLoss must be greater than 0'),
    targetPrice: z.coerce.number().positive('targetPrice must be greater than 0'),
    entryTime: z.coerce.date({ errorMap: () => ({ message: 'entryTime must be a valid date' }) }),
    expiryTime: z.coerce.date({ errorMap: () => ({ message: 'expiryTime must be a valid date' }) }),
  })
  .superRefine((data, ctx) => {
    const { direction, entryPrice, stopLoss, targetPrice, entryTime, expiryTime } = data;

    // Direction-aware price ordering.
    if (direction === 'BUY') {
      if (!(stopLoss < entryPrice)) {
        ctx.addIssue({
          path: ['stopLoss'],
          code: z.ZodIssueCode.custom,
          message: 'For BUY, stopLoss must be less than entryPrice',
        });
      }
      if (!(targetPrice > entryPrice)) {
        ctx.addIssue({
          path: ['targetPrice'],
          code: z.ZodIssueCode.custom,
          message: 'For BUY, targetPrice must be greater than entryPrice',
        });
      }
    } else {
      if (!(stopLoss > entryPrice)) {
        ctx.addIssue({
          path: ['stopLoss'],
          code: z.ZodIssueCode.custom,
          message: 'For SELL, stopLoss must be greater than entryPrice',
        });
      }
      if (!(targetPrice < entryPrice)) {
        ctx.addIssue({
          path: ['targetPrice'],
          code: z.ZodIssueCode.custom,
          message: 'For SELL, targetPrice must be less than entryPrice',
        });
      }
    }

    // Expiry must be strictly after entry.
    if (!(expiryTime.getTime() > entryTime.getTime())) {
      ctx.addIssue({
        path: ['expiryTime'],
        code: z.ZodIssueCode.custom,
        message: 'expiryTime must be after entryTime',
      });
    }

    // Entry may be backdated up to 24h, but no older (historical support limit).
    const now = Date.now();
    if (entryTime.getTime() < now - MAX_BACKDATE_MS) {
      ctx.addIssue({
        path: ['entryTime'],
        code: z.ZodIssueCode.custom,
        message: 'entryTime cannot be more than 24 hours in the past',
      });
    }
  });

module.exports = { createSignalSchema, MAX_BACKDATE_MS };
