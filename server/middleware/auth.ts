import { NextFunction, Request, Response } from 'express';
import { verifyToken } from '../utils/crypto.js';
import { findUserById } from '../../src/db/index.js';

export interface AuthUser {
  userId: string;
  role: string;
  name: string;
  email: string;
  status: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Extract the raw Bearer token from an Authorization header, or ''. */
export function extractToken(req: Request): string {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return '';
}

/**
 * Resolve the authenticated, active user from a request, or null.
 * Used by requireAuth and by handlers that need optional auth (e.g. customer table polling).
 */
export async function resolveAuthUser(req: Request): Promise<AuthUser | null> {
  const token = extractToken(req);
  if (!token) return null;

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return null;
  }

  const user = await findUserById(payload.userId);
  if (!user || user.status !== 'active') return null;

  return {
    userId: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    status: user.status || 'active'
  };
}

/**
 * Express middleware requiring a valid JWT and an active account.
 * Pass allowed roles to restrict access; omit for any authenticated user.
 */
export function requireAuth(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await resolveAuthUser(req);
      if (!user) {
        return res.status(401).json({ error: 'Authentication required. Please sign in.' });
      }

      req.user = user;

      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        return res.status(403).json({ error: 'You do not have permission to perform this action.' });
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
