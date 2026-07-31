import { NextFunction, Request, Response } from 'express';

/** Error with an HTTP status code, thrown by route handlers and validators. */
export class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

/** Centralized 404 handler for unknown routes. */
export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/** Centralized error handler. Converts HttpError to its status, everything else to 500. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const e = err as { status?: number; message?: string };

  if (e instanceof HttpError) {
    return res.status(e.status).json({ error: e.message });
  }

  const status = typeof e?.status === 'number' && e.status >= 400 && e.status < 600 ? e.status : 500;

  // Only log real failures (5xx). Expected client errors (401/403/404/409/…) are noisy.
  if (status >= 500) {
    console.error('Unhandled error:', e?.message || err);
  }

  return res.status(status).json({ error: 'Internal server error. Please try again later.' });
}
