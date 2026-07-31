import { Router } from 'express';
import {
  findUserByEmail,
  findUserById,
  getUserWithCredentials,
  createUser,
  updateUser,
  deleteUser,
  getPendingWaiters,
  findStaffByEmail,
  createStaffMember,
  updateStaffMember
} from '../../src/db/index.js';
import type { User } from '../../src/types.js';
import { hashPassword, verifyPassword, signToken } from '../utils/crypto.js';
import { generateId } from '../utils/id.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { asString, asEnum } from '../middleware/validate.js';

const router = Router();

/**
 * Strip sensitive/internal fields before returning a user to a client.
 * NEVER return passwordHash, internal notes, or credentials to clients.
 */
export function sanitizeUser(user: User | null | undefined) {
  if (!user) return null;
  const safe: Record<string, unknown> = { ...user };
  delete safe.passwordHash;
  delete (safe as Record<string, unknown>).password_hash;
  delete (safe as Record<string, unknown>).internalNotes;
  return safe;
}

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    const password = String(req.body?.password || '');
    const role = req.body?.role as string | undefined;

    if (!email) throw new HttpError(400, 'Email is required.');
    if (!password) throw new HttpError(400, 'Password is required.');

    const user = await getUserWithCredentials(email);
    if (!user) throw new HttpError(401, 'No account found with this email.');

    const valid = await verifyPassword(password, user.passwordHash || '');
    if (!valid) throw new HttpError(401, 'Invalid email or password.');

    if (user.status === 'pending_approval') {
      throw new HttpError(403, 'Your registration is pending admin approval.');
    }
    if (user.status === 'rejected') {
      throw new HttpError(403, 'Your registration was declined.');
    }
    if (user.status !== 'active') {
      throw new HttpError(401, 'Account is not active.');
    }

    if (role) {
      const authorized = user.role === role || (role === 'admin' && user.role === 'manager');
      if (!authorized) throw new HttpError(401, `Invalid credentials for ${role} role.`);
    }

    const token = signToken({ userId: user.id, role: user.role });
    res.json({ success: true, user: sanitizeUser(user), token });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/register  (waiter registration request, pending approval)
router.post('/register', async (req, res, next) => {
  try {
    const name = asString(req.body?.name, { field: 'Name', min: 1, max: 120 });
    const email = asString(req.body?.email, { field: 'Email', min: 1, max: 120 }).toLowerCase().trim();
    const password = asString(req.body?.password, { field: 'Password', min: 6 });

    const existing = await findUserByEmail(email);
    if (existing) {
      if (existing.status === 'pending_approval') {
        throw new HttpError(409, 'Registration is already pending admin approval.');
      }
      if (existing.status === 'rejected') {
        await deleteUser(existing.id);
      } else {
        throw new HttpError(409, 'Staff account with this email already exists. Please log in.');
      }
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser(
      {
        id: generateId('usr'),
        name,
        email,
        role: 'waiter',
        status: 'pending_approval',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
      },
      passwordHash
    );

    res.json({
      success: true,
      message: 'Registration requested! An administrator will review and approve your account.',
      isPendingApproval: true,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/pending-waiters
router.get('/pending-waiters', requireAuth('admin', 'manager'), async (_req, res, next) => {
  try {
    const pendingWaiters = await getPendingWaiters();
    res.json({ success: true, pendingWaiters });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/approve-waiter
router.post('/approve-waiter', requireAuth('admin', 'manager'), async (req, res, next) => {
  try {
    const userId = asString(req.body?.userId, { field: 'userId' });
    const action = asEnum(req.body?.action, ['approve', 'reject'] as const, 'action');

    const user = await findUserById(userId);
    if (!user) throw new HttpError(404, 'Staff registration request not found.');

    if (action === 'approve') {
      const updated = await updateUser(userId, { status: 'active' });

      const existingStaff = await findStaffByEmail(user.email);
      if (!existingStaff) {
        await createStaffMember({
          id: generateId('stf'),
          name: user.name,
          role: 'waiter',
          email: user.email,
          phone: '',
          shift: 'Morning',
          status: 'active',
          ordersHandledToday: 0,
          efficiencyRating: 95,
          avatar: user.avatar || ''
        });
      } else {
        await updateStaffMember(existingStaff.id, { status: 'active' });
      }

      return res.json({ success: true, message: `${user.name} approved as Active Waiter!`, user: sanitizeUser(updated) });
    }

    const updated = await updateUser(userId, { status: 'rejected' });
    return res.json({ success: true, message: `Registration request for ${user.name} declined.`, user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth(), async (req, res, next) => {
  try {
    const user = await findUserById(req.user!.userId);
    if (!user) throw new HttpError(401, 'Account not found.');
    res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout  (stateless JWT: client discards the token)
router.post('/logout', async (_req, res) => {
  res.json({ success: true, message: 'Signed out.' });
});

export default router;
