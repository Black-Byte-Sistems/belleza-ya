import type { NextFunction, Request, Response } from 'express';
import { StoreError } from '../../domain/errors.js';

interface HttpLikeError {
  readonly status?: number;
  readonly statusCode?: number;
  readonly type?: string;
  readonly code?: string;
  readonly message?: string;
}

const DB_UNAVAILABLE_CODES = new Set(['ECONNREFUSED', 'ETIMEDOUT', '57P01', '57P03', '08006', '08001']);

/** Clean JSON 404 fallback so Express never exposes default HTML responses. */
export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Endpoint not found', code: 'NOT_FOUND' });
}

/** Global Express error handler translating parser, database, and unexpected failures into safe JSON. */
export function globalErrorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (res.headersSent) return;

  if (err instanceof StoreError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  const candidate = (err && typeof err === 'object' ? err : {}) as HttpLikeError;
  if (candidate.type === 'entity.parse.failed' || (err instanceof SyntaxError && candidate.status === 400)) {
    res.status(400).json({ error: 'Malformed JSON request body', code: 'INVALID_JSON' });
    return;
  }
  if (candidate.type === 'entity.too.large' || candidate.status === 413) {
    res.status(413).json({ error: 'Request payload exceeds maximum allowed size', code: 'PAYLOAD_TOO_LARGE' });
    return;
  }
  if (candidate.code && DB_UNAVAILABLE_CODES.has(candidate.code)) {
    res.status(503).json({ error: 'Service database temporarily unavailable', code: 'DB_UNAVAILABLE' });
    return;
  }
  if (candidate.code === '23505' || candidate.code === '23P01') {
    res.status(409).json({ error: 'Resource conflict with existing record', code: 'CONFLICT' });
    return;
  }
  if (candidate.code === '23503') {
    res.status(400).json({ error: 'Referenced resource does not exist', code: 'INVALID_REFERENCE' });
    return;
  }

  console.error('[trazzo-api] unhandled error:', candidate.message ?? 'unknown');
  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL_ERROR' });
}
