import { HttpError } from './errorHandler.js';

/**
 * Lightweight Zod-like request body validation helpers.
 * Every helper throws an HttpError(400) with a meaningful message on invalid input.
 */

/** Throw 400 if any required field is missing, null, or an empty string. */
export function requireBody(body: Record<string, unknown>, fields: string[]): void {
  const missing = fields.filter(
    (f) => body[f] === undefined || body[f] === null || body[f] === ''
  );
  if (missing.length > 0) {
    throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}`);
  }
}

/** Coerce to a finite number with optional min/max bounds. */
export function asNumber(v: unknown, opts: { min?: number; max?: number; field?: string } = {}): number {
  const field = opts.field || 'Value';
  const n = Number(v);
  if (!Number.isFinite(n)) throw new HttpError(400, `${field} must be a number.`);
  if (opts.min !== undefined && n < opts.min) throw new HttpError(400, `${field} must be at least ${opts.min}.`);
  if (opts.max !== undefined && n > opts.max) throw new HttpError(400, `${field} must be at most ${opts.max}.`);
  return n;
}

/** Validate a non-empty trimmed string with optional min/max length. */
export function asString(v: unknown, opts: { min?: number; max?: number; field?: string } = {}): string {
  const field = opts.field || 'Value';
  if (typeof v !== 'string' || v.trim() === '') {
    throw new HttpError(400, `${field} must be a non-empty string.`);
  }
  const s = v.trim();
  if (opts.min !== undefined && s.length < opts.min) throw new HttpError(400, `${field} must be at least ${opts.min} characters.`);
  if (opts.max !== undefined && s.length > opts.max) throw new HttpError(400, `${field} must be at most ${opts.max} characters.`);
  return s;
}

/** Validate that a value is one of a fixed set of literals. */
export function asEnum<T extends string>(v: unknown, allowed: readonly T[], field = 'Value'): T {
  if (!allowed.includes(v as T)) {
    throw new HttpError(400, `${field} must be one of: ${allowed.join(', ')}.`);
  }
  return v as T;
}

/** Validate a boolean. */
export function asBoolean(v: unknown, field = 'Value'): boolean {
  if (typeof v !== 'boolean') throw new HttpError(400, `${field} must be a boolean.`);
  return v;
}

/** Return an array (or empty array) without trusting the client's shape. */
export function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
