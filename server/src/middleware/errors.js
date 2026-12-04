/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/middleware/errors.js
 * Turns errors into friendly JSON replies: { "error": "..." }
 */

// Any /api URL that doesn't match a route
export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

export function errorHandler(err, req, res, next) {
  // Prisma error codes: P2025 = record not found, P2002 = duplicate of a unique field
  if (err.code === 'P2025') return res.status(404).json({ error: 'Record not found' });
  if (err.code === 'P2002') return res.status(409).json({ error: 'That already exists' });
  if (err.name === 'MulterError') return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Photo must be 5 MB or smaller' : err.message });

  const status = err.status || 500;
  if (status >= 500) console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);

  
  const message = status < 500 ? err.message : 'Something went wrong. Please try again.';
  res.status(status).json({ error: message });
}