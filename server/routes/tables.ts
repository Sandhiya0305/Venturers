import { Router } from 'express';
import { getTables, findTableById, createTable, updateTable, deleteTable } from '../../src/db/index.js';
import type { Table } from '../../src/types.js';
import { generateId } from '../utils/id.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { asNumber, asString, asEnum } from '../middleware/validate.js';

const router = Router();

const TABLE_SECTIONS = ['Main Dining', 'Patio Terrace', 'VIP Lounge', 'Bar Section'] as const;
const TABLE_STATUSES = ['available', 'occupied', 'reserved', 'needs_cleaning'] as const;

// GET /api/tables -> PUBLIC (customers need table status for QR scanning)
router.get('/', async (_req, res, next) => {
  try {
    const tables = await getTables();
    res.json(tables);
  } catch (err) {
    next(err);
  }
});

// POST /api/tables -> admin/manager only
router.post('/', requireAuth('admin', 'manager'), async (req, res, next) => {
  try {
    const body = req.body || {};
    const tableNumber = asString(body.tableNumber, { field: 'tableNumber', max: 16 }).toUpperCase();
    const capacity = asNumber(body.capacity, { min: 1, max: 100, field: 'capacity' });
    const section = asEnum(body.section || 'Main Dining', TABLE_SECTIONS, 'section');

    const table = await createTable({
      id: generateId('tbl'),
      tableNumber,
      capacity,
      section,
      status: 'available'
    });

    res.json({ success: true, table });
  } catch (err) {
    next(err);
  }
});

// PUT /api/tables/:id -> admin/manager/waiter (waiters may update status only)
router.put('/:id', requireAuth('admin', 'manager', 'waiter'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await findTableById(id);
    if (!existing) throw new HttpError(404, 'Table not found.');

    const role = req.user!.role;
    const body = req.body || {};
    const updates: Partial<Table> = {};

    if (role === 'waiter') {
      if (body.status === undefined) throw new HttpError(400, 'Waiters may only update table status.');
      updates.status = asEnum(body.status, TABLE_STATUSES, 'status');
    } else {
      if (body.tableNumber !== undefined) updates.tableNumber = asString(body.tableNumber, { field: 'tableNumber', max: 16 }).toUpperCase();
      if (body.capacity !== undefined) updates.capacity = asNumber(body.capacity, { min: 1, max: 100, field: 'capacity' });
      if (body.section !== undefined) updates.section = asEnum(body.section, TABLE_SECTIONS, 'section');
      if (body.status !== undefined) updates.status = asEnum(body.status, TABLE_STATUSES, 'status');
    }

    const updated = await updateTable(id, updates);
    res.json({ success: true, table: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/tables/:id -> admin only
router.delete('/:id', requireAuth('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await findTableById(id);
    if (!existing) throw new HttpError(404, 'Table not found.');
    await deleteTable(id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
