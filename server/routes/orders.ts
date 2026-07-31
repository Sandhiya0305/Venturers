import { Router } from 'express';
import {
  getOrders,
  getOrdersByTableNumber,
  findOrderById,
  createOrder,
  updateOrder,
  findMenuItemById,
  findTableById,
  findTableByNumber,
  updateTable
} from '../../src/db/index.js';
import type { Order, OrderItem } from '../../src/types.js';
import { generateId } from '../utils/id.js';
import { requireAuth, resolveAuthUser } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { asArray, asNumber, asEnum } from '../middleware/validate.js';
import { computeOrderTotals, getRemaining, validatePayment, isPaymentMethod } from '../services/payment.js';
import { decrementForOrder } from '../services/inventory.js';

const router = Router();

const STAFF_ROLES = ['admin', 'manager', 'kitchen', 'waiter'] as const;

/** Remove payment-splits detail before returning an order to customers. */
function stripPaymentDetails(order: Order) {
  const { paymentSplits, ...rest } = order;
  void paymentSplits;
  return rest;
}

// GET /api/orders
// - ?table=T01 -> PUBLIC: customer's own active table order (no split details)
// - otherwise -> requireAuth + role-based filtering
router.get('/', async (req, res, next) => {
  try {
    const { table } = req.query;

    if (typeof table === 'string' && table.trim()) {
      const rows = await getOrdersByTableNumber(table.trim().toUpperCase());
      const safe = rows
        .filter((o) => !o.isPaid && o.status !== 'paid')
        .map(stripPaymentDetails);
      return res.json(safe);
    }

    const user = await resolveAuthUser(req);
    if (!user) return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    if (!(STAFF_ROLES as readonly string[]).includes(user.role)) {
      return res.status(403).json({ error: 'You do not have permission to view orders.' });
    }

    let orders = await getOrders();

    if (user.role === 'kitchen') {
      orders = orders.filter((o) => ['pending', 'cooking', 'ready'].includes(o.status));
      orders = orders.map((o) => {
        const { paidAmount, paymentSplits, isPaid, paymentMethod, ...rest } = o;
        void paidAmount; void paymentSplits; void isPaid; void paymentMethod;
        return rest as Order;
      });
    } else if (user.role === 'waiter') {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      orders = orders.filter(
        (o) => !o.isPaid && o.status !== 'paid' && new Date(o.createdAt).getTime() >= startOfToday.getTime()
      );
    }

    res.json(orders);
  } catch (err) {
    next(err);
  }
});

// POST /api/orders -> PUBLIC (customer orders from table QR), prices re-verified server-side
router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};
    const tableId = typeof body.tableId === 'string' ? body.tableId : '';
    const tableNumber = typeof body.tableNumber === 'string' ? body.tableNumber : 'T01';
    const customerNotes = typeof body.customerNotes === 'string' ? body.customerNotes : undefined;

    const rawItems = asArray(body.items);
    if (rawItems.length === 0) throw new HttpError(400, 'Order must contain at least one item.');

    // NEVER trust client prices: look up each item in the DB
    const orderItems: OrderItem[] = [];
    for (const raw of rawItems) {
      const item = raw as Record<string, unknown>;
      const menuItemId = typeof item.menuItemId === 'string' ? item.menuItemId : '';
      const menuItem = menuItemId ? await findMenuItemById(menuItemId) : null;
      if (!menuItem || menuItem.isAvailable === false) {
        throw new HttpError(400, `Menu item is not available: ${menuItem?.name || menuItemId || 'unknown'}`);
      }

      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
      orderItems.push({
        id: generateId('oi'),
        menuItemId: menuItem.id,
        name: menuItem.name,
        price: Number(menuItem.price),
        quantity,
        specialRequest: typeof item.specialRequest === 'string' ? item.specialRequest : undefined,
        spicinessLevel: Number(item.spicinessLevel) || 0,
        status: 'pending'
      });
    }

    const { subtotal, taxAmount, totalAmount } = computeOrderTotals(orderItems);
    const now = new Date().toISOString();

    const order = await createOrder(
      {
        id: generateId('ord'),
        tableId,
        tableNumber,
        items: orderItems,
        subtotal,
        taxAmount,
        totalAmount,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        isPaid: false,
        paidAmount: 0,
        paymentSplits: []
      },
      orderItems
    );

    // Mark the table occupied
    const table = tableId ? await findTableById(tableId) : null;
    if (table) {
      await updateTable(table.id, { status: 'occupied' });
    } else {
      const byNumber = await findTableByNumber(tableNumber);
      if (byNumber) await updateTable(byNumber.id, { status: 'occupied' });
    }

    // Decrement stock (best effort; never fail the order because of inventory issues)
    try {
      await decrementForOrder(orderItems);
    } catch (err) {
      console.error('Inventory decrement failed (order still accepted):', err);
    }

    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
});

// PUT /api/orders/:id -> admin/manager/kitchen only
router.put('/:id', requireAuth('admin', 'manager', 'kitchen'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await findOrderById(id);
    if (!existing) throw new HttpError(404, 'Order not found.');

    const role = req.user!.role;
    const body = req.body || {};
    const updates: Partial<Order> = {};

    if (role === 'kitchen') {
      // Kitchen may ONLY update status, and only through the kitchen flow
      if (body.status === undefined) throw new HttpError(400, 'Kitchen may only update order status.');
      updates.status = asEnum(body.status, ['pending', 'cooking', 'ready', 'served'], 'status');
    } else {
      // Admin/manager: everything except isPaid/paidAmount/paymentSplits (use the payment endpoint)
      if (body.tableId !== undefined) updates.tableId = typeof body.tableId === 'string' ? body.tableId : '';
      if (body.tableNumber !== undefined) updates.tableNumber = String(body.tableNumber);
      if (body.subtotal !== undefined) updates.subtotal = asNumber(body.subtotal, { min: 0, field: 'subtotal' });
      if (body.taxAmount !== undefined) updates.taxAmount = asNumber(body.taxAmount, { min: 0, field: 'taxAmount' });
      if (body.totalAmount !== undefined) updates.totalAmount = asNumber(body.totalAmount, { min: 0, field: 'totalAmount' });
      if (body.status !== undefined) updates.status = asEnum(body.status, ['pending', 'cooking', 'ready', 'served', 'paid'], 'status');
      if (body.paymentMethod !== undefined) updates.paymentMethod = asEnum(body.paymentMethod, ['upi', 'cash', 'card'], 'paymentMethod');
      if (body.customerNotes !== undefined) updates.customerNotes = typeof body.customerNotes === 'string' ? body.customerNotes : undefined;
    }

    const updated = await updateOrder(id, updates);

    // Reflect status on the table
    const table = updated.tableId ? await findTableById(updated.tableId) : null;
    if (table) {
      if (updated.status === 'paid') {
        await updateTable(table.id, { status: 'needs_cleaning' });
      } else if (updated.status === 'served' && table.status === 'occupied') {
        await updateTable(table.id, { status: 'occupied' });
      }
    }

    res.json({ success: true, order: updated });
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/:id/payment -> PUBLIC (customer pays), amount strictly validated
router.post('/:id/payment', async (req, res, next) => {
  try {
    const { id } = req.params;
    const order = await findOrderById(id);
    if (!order) throw new HttpError(400, 'Order not found.');

    const remaining = getRemaining(order);
    if (remaining <= 0.001) throw new HttpError(400, 'Order is already fully paid.');

    const amount = asNumber(req.body?.amount, { min: 0.01, field: 'amount' });
    const method = isPaymentMethod(req.body?.method) ? req.body.method : 'upi';
    const splitType = typeof req.body?.splitType === 'string' ? req.body.splitType : 'full';
    const guestIndex = req.body?.guestIndex === undefined ? 0 : Math.max(0, Math.floor(Number(req.body.guestIndex) || 0));

    validatePayment(order, amount);

    const newPaidAmount = Number(((order.paidAmount || 0) + amount).toFixed(2));
    const isFullyPaid = newPaidAmount >= order.totalAmount - 0.001;

    const splitRecord = {
      id: generateId('sp'),
      amount: Number(amount.toFixed(2)),
      method,
      splitType,
      guestIndex,
      paidAt: new Date().toISOString()
    };

    const updated = await updateOrder(id, {
      isPaid: isFullyPaid,
      paidAmount: newPaidAmount,
      paymentSplits: [...(order.paymentSplits || []), splitRecord],
      paymentMethod: method,
      status: isFullyPaid ? 'paid' : order.status || 'pending'
    });

    if (isFullyPaid && updated.tableId) {
      const table = await findTableById(updated.tableId);
      if (table) await updateTable(table.id, { status: 'needs_cleaning' });
    }

    res.json({
      success: true,
      paidAmount: newPaidAmount,
      remaining: Math.max(0, Number((order.totalAmount - newPaidAmount).toFixed(2))),
      isFullyPaid,
      order: updated
    });
  } catch (err) {
    next(err);
  }
});

export default router;
