import { Router } from 'express';
import { getStaff } from '../../src/db/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// GET /api/staff -> admin/manager only
router.get('/', requireAuth('admin', 'manager'), async (_req, res, next) => {
  try {
    const staff = await getStaff();
    res.json(staff);
  } catch (err) {
    next(err);
  }
});

export default router;
