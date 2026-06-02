'use strict';

const { badRequest } = require('../utils/http-error');

/**
 * Validation middleware factory. Runs a Zod schema against req.body and stores
 * the parsed, typed result on req.validated. On failure it throws a 400 with a
 * flattened list of field errors so the frontend can render inline feedback.
 *
 * @param {import('zod').ZodSchema} schema
 */
function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || '(root)',
        message: issue.message,
      }));
      return next(badRequest('Validation failed', details));
    }
    req.validated = result.data;
    next();
  };
}

module.exports = { validateBody };
