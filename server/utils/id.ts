import { randomUUID } from 'crypto';

/**
 * Generates a unique, non-guessable database ID with the given prefix.
 * Uses crypto.randomUUID (never Date.now() or Math.random()).
 */
export function generateId(prefix: string): string {
  return `${prefix}_${randomUUID().replace(/-/g, '')}`;
}
