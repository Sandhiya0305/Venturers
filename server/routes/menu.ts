import { Router } from 'express';
import {
  getMenuItems,
  findMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem
} from '../../src/db/index.js';
import type { MenuItem } from '../../src/types.js';
import { generateId } from '../utils/id.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { asNumber, asString, asEnum, asBoolean } from '../middleware/validate.js';

const router = Router();

const MENU_CATEGORIES = [
  'Starters',
  'Main Course',
  'Wood-fired Pizza',
  'Pastas & Bowls',
  'Desserts',
  'Artisanal Beverages',
  'Chef Specials'
] as const;

const DIETARY_TYPES = ['veg', 'non-veg', 'vegan'] as const;

// GET /api/menu -> PUBLIC
router.get('/', async (_req, res, next) => {
  try {
    const items = await getMenuItems();
    res.json(items);
  } catch (err) {
    next(err);
  }
});

// POST /api/menu -> admin/manager only
router.post('/', requireAuth('admin', 'manager'), async (req, res, next) => {
  try {
    const body = req.body || {};

    const name = asString(body.name, { field: 'name', min: 1, max: 160 });
    const category = asEnum(body.category, MENU_CATEGORIES, 'category');
    const price = asNumber(body.price, { min: 0.01, field: 'price' });
    const dietary = asEnum(body.dietary, DIETARY_TYPES, 'dietary');
    const prepTimeMinutes = asNumber(body.prepTimeMinutes, { min: 0, max: 1440, field: 'prepTimeMinutes' });
    const description = typeof body.description === 'string' ? body.description : '';

    const item = await createMenuItem({
      id: generateId('m'),
      name,
      category,
      price,
      description,
      image: typeof body.image === 'string' ? body.image : '',
      dietary,
      spiciness: Number(body.spiciness) || 0,
      isAvailable: body.isAvailable === undefined ? true : asBoolean(body.isAvailable, 'isAvailable'),
      prepTimeMinutes,
      rating: Number(body.rating) || 4.8,
      popular: !!body.popular
    });

    res.json({ success: true, item });
  } catch (err) {
    next(err);
  }
});

// PUT /api/menu/:id -> admin/manager only; update allowed fields only
router.put('/:id', requireAuth('admin', 'manager'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await findMenuItemById(id);
    if (!existing) throw new HttpError(404, 'Menu item not found.');

    const body = req.body || {};
    const updates: Partial<MenuItem> = {};

    if (body.name !== undefined) updates.name = asString(body.name, { field: 'name', max: 160 });
    if (body.category !== undefined) updates.category = asEnum(body.category, MENU_CATEGORIES, 'category');
    if (body.price !== undefined) updates.price = asNumber(body.price, { min: 0.01, field: 'price' });
    if (body.description !== undefined) updates.description = typeof body.description === 'string' ? body.description : '';
    if (body.image !== undefined) updates.image = typeof body.image === 'string' ? body.image : '';
    if (body.dietary !== undefined) updates.dietary = asEnum(body.dietary, DIETARY_TYPES, 'dietary');
    if (body.spiciness !== undefined) updates.spiciness = asNumber(body.spiciness, { min: 0, max: 3, field: 'spiciness' });
    if (body.isAvailable !== undefined) updates.isAvailable = asBoolean(body.isAvailable, 'isAvailable');
    if (body.prepTimeMinutes !== undefined) updates.prepTimeMinutes = asNumber(body.prepTimeMinutes, { min: 0, max: 1440, field: 'prepTimeMinutes' });
    if (body.rating !== undefined) updates.rating = asNumber(body.rating, { min: 0, max: 5, field: 'rating' });
    if (body.popular !== undefined) updates.popular = asBoolean(body.popular, 'popular');

    const updated = await updateMenuItem(id, updates);
    return res.json({ success: true, item: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/menu/:id -> admin only
router.delete('/:id', requireAuth('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await findMenuItemById(id);
    if (!existing) throw new HttpError(404, 'Menu item not found.');
    await deleteMenuItem(id);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
