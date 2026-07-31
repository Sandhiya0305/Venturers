import { findUserByEmail, createUser, updateUser, getUserWithCredentials, getStaff } from '../src/db/index.js';
import { hashPassword } from './utils/crypto.js';
import { generateId } from './utils/id.js';
import type { StaffMember } from '../src/types.js';

/**
 * Demo credentials (bcrypt-hashed, never plaintext in DB):
 *   admin@restoserve.com / restoserve123  (role: admin)
 *   manager@restoserve.com / restoserve123 (role: manager)
 *   kitchen@restoserve.com / restoserve123 (role: kitchen)
 *   waiter@restoserve.com / restoserve123  (role: waiter)
 */
const DEMO_PASSWORD = 'restoserve123';

const initialUsers = [
  {
    name: 'Eleanor Vance',
    email: 'admin@restoserve.com',
    role: 'admin' as const,
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  },
  {
    name: 'Sophia Lin',
    email: 'manager@restoserve.com',
    role: 'manager' as const,
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80'
  },
  {
    name: 'Chef Dave Ross & Kitchen Crew',
    email: 'kitchen@restoserve.com',
    role: 'kitchen' as const,
    avatar: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=150&auto=format&fit=crop&q=80'
  },
  {
    name: 'Elena Rostova',
    email: 'waiter@restoserve.com',
    role: 'waiter' as const,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  }
];

/** Idempotent seed of demo staff accounts. Never exposed as a route in production. */
export async function seedInitialUsers(): Promise<void> {
  const seenEmails = new Set<string>();

  for (const u of initialUsers) {
    seenEmails.add(u.email);
    await ensureLoginAccount(
      { name: u.name, email: u.email, role: u.role, avatar: u.avatar },
      DEMO_PASSWORD
    );
  }

  // Every staff member listed in the `staff` table gets a login account too,
  // so anyone visible in the Admin staff list can actually sign in.
  try {
    const staffMembers = await getStaff();
    for (const member of staffMembers) {
      const email = member.email.toLowerCase().trim();
      if (!email || seenEmails.has(email)) continue;
      seenEmails.add(email);
      await ensureLoginAccount(
        { name: member.name, email, role: member.role, avatar: member.avatar || '' },
        DEMO_PASSWORD
      );
    }
  } catch (err) {
    console.error('Seed staff logins skipped (continuing startup):', err);
  }
}

async function ensureLoginAccount(
  u: { name: string; email: string; role: StaffMember['role'] | 'manager' | 'admin'; avatar: string },
  password: string
): Promise<void> {
  const existing = await findUserByEmail(u.email);
  if (!existing) {
    const passwordHash = await hashPassword(password);
    await createUser({ id: generateId('usr'), ...u, status: 'active' }, passwordHash);
    console.log(`Seeded user: ${u.email} (${u.role})`);
    return;
  }

  // Repair placeholder/invalid hashes (e.g. from schema.sql) so demo logins keep working.
  // A valid bcrypt hash is 60 chars and starts with "$2"; never overwrite a real password.
  const creds = await getUserWithCredentials(u.email);
  const currentHash = creds?.passwordHash || '';
  const looksValidBcrypt = currentHash.startsWith('$2') && currentHash.length === 60;
  if (!looksValidBcrypt) {
    const passwordHash = await hashPassword(password);
    await updateUser(existing.id, { passwordHash });
    console.log(`Re-hashed password for: ${u.email} (${u.role})`);
  }
}
