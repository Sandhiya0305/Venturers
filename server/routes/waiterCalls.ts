import { Router } from 'express';
import { getWaiterCalls, createWaiterCall, updateWaiterCall } from '../../src/db/index.js';
import type { WaiterCallType } from '../../src/types.js';
import { generateId } from '../utils/id.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { asEnum, asString } from '../middleware/validate.js';

const router = Router();

const CALL_TYPES = ['call_waiter', 'request_water', 'request_bill', 'clean_table'] as const;
const CALL_STATUSES = ['pending', 'accepted', 'in_progress', 'completed', 'attended'] as const;

// GET /api/waiter-calls -> staff only
router.get('/', requireAuth('admin', 'manager', 'waiter'), async (_req, res, next) => {
  try {
    const calls = await getWaiterCalls();
    res.json(calls);
  } catch (err) {
    next(err);
  }
});

// POST /api/waiter-calls -> PUBLIC (customer taps a service button on the table)
router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};
    const tableId = typeof body.tableId === 'string' ? body.tableId : '';
    const tableNumber = typeof body.tableNumber === 'string' ? body.tableNumber : 'T01';
    const type = asEnum(body.type, CALL_TYPES, 'type');
    const notes = typeof body.notes === 'string' ? body.notes : undefined;

    const call = await createWaiterCall({
      id: generateId('wc'),
      tableId,
      tableNumber,
      type,
      status: 'pending',
      timestamp: new Date().toISOString(),
      notes
    });

    res.json({ success: true, call });
  } catch (err) {
    next(err);
  }
});

// PUT /api/waiter-calls/:id -> staff only
router.put('/:id', requireAuth('admin', 'manager', 'waiter'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const calls = await getWaiterCalls();
    const existing = calls.find((c) => c.id === id);
    if (!existing) throw new HttpError(404, 'Waiter call not found.');

    const status = asEnum(req.body?.status || 'attended', CALL_STATUSES, 'status');
    const updated = await updateWaiterCall(id, { status });
    res.json({ success: true, call: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
