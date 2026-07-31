import { Router } from 'express';
import { getReviews, createReview } from '../../src/db/index.js';
import { generateId } from '../utils/id.js';
import { requireAuth } from '../middleware/auth.js';
import { asNumber } from '../middleware/validate.js';

const router = Router();

// GET /api/reviews -> admin/manager only (analytics)
router.get('/', requireAuth('admin', 'manager'), async (_req, res, next) => {
  try {
    const reviews = await getReviews();
    res.json(reviews);
  } catch (err) {
    next(err);
  }
});

// POST /api/reviews -> PUBLIC (customer feedback after dining)
router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};
    const rating = (v: unknown, field: string) => Math.min(5, Math.max(1, asNumber(v, { min: 1, max: 5, field }) || 5));

    const review = await createReview({
      id: generateId('rev'),
      tableNumber: typeof body.tableNumber === 'string' ? body.tableNumber : 'T01',
      orderId: typeof body.orderId === 'string' ? body.orderId : undefined,
      serviceRating: rating(body.serviceRating, 'serviceRating'),
      ambienceRating: rating(body.ambienceRating, 'ambienceRating'),
      staffRating: rating(body.staffRating, 'staffRating'),
      foodRating: rating(body.foodRating, 'foodRating'),
      comments: typeof body.comments === 'string' ? body.comments : '',
      customerName: typeof body.customerName === 'string' && body.customerName ? body.customerName : 'Dining Guest',
      createdAt: new Date().toISOString()
    });

    res.json({ success: true, review });
  } catch (err) {
    next(err);
  }
});

export default router;
