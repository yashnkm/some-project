'use strict';

const { PrismaClient } = require('@prisma/client');

/**
 * Single shared PrismaClient instance for the whole process. Creating a new
 * client per request would exhaust the connection pool.
 */
const prisma = new PrismaClient();

module.exports = prisma;
