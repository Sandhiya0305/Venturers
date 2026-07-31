import { Router } from 'express';
import { getInventory, findInventoryById, updateInventoryItem } from '../../src/db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { asNumber } from '../middleware/validate.js';

const router = Router();

// GET /api/inventory -> admin/manager/kitchen
router.get('/', requireAuth('admin', 'manager', 'kitchen'), async (req, res, next) => {
  try {
    const inventory = await getInventory();
    const role = req.user!.role;

    if (role === 'kitchen') {
      // Kitchen never sees cost data
      const kitchenView = inventory.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        minThreshold: item.minThreshold,
        isLowStock: item.quantity <= item.minThreshold
      }));
      return res.json(kitchenView);
    }

    res.json(inventory);
  } catch (err) {
    next(err);
  }
});

// PUT /api/inventory/:id -> admin/manager only
router.put('/:id', requireAuth('admin', 'manager'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await findInventoryById(id);
    if (!existing) throw new HttpError(404, 'Inventory item not found.');

    const body = req.body || {};
    const updates: Record<string, unknown> = {};

    if (body.quantity !== undefined) updates.quantity = asNumber(body.quantity, { min: 0, field: 'quantity' });
    if (body.minThreshold !== undefined) updates.minThreshold = asNumber(body.minThreshold, { min: 0, field: 'minThreshold' });
    if (body.costPerUnit !== undefined) updates.costPerUnit = asNumber(body.costPerUnit, { min: 0, field: 'costPerUnit' });

    const updated = await updateInventoryItem(id, {
      ...updates,
      lastRestocked: new Date().toISOString().split('T')[0]
    });
    res.json({ success: true, item: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
