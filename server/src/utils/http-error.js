'use strict';

/**
 * Application-level error carrying an HTTP status code. Thrown by services and
 * translated to a JSON response by the central error handler. Keeps controllers
 * free of status-code logic.
 */
class AppError extends Error {
  /**
   * @param {number} statusCode
   * @param {string} message
   * @param {unknown} [details] optional structured detail (e.g. validation issues)
   */
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

const badRequest = (message, details) => new AppError(400, message, details);
const notFound = (message = 'Resource not found') => new AppError(404, message);

module.exports = { AppError, badRequest, notFound };
