import { HttpError } from '../middleware/errorHandler.js';
import type { Order, PaymentMethod, SplitType } from '../../src/types.js';

export const TAX_RATE = 0.10;

export interface Totals {
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
}

/**
 * Compute subtotal / 10% tax / total from server-verified order items.
 * All prices must come from the DB, never from the client.
 */
export function computeOrderTotals(items: Array<{ price: number; quantity: number }>): Totals {
  const subtotal = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
  const taxAmount = Number((subtotal * TAX_RATE).toFixed(2));
  const totalAmount = Number((subtotal + taxAmount).toFixed(2));
  return { subtotal, taxAmount, totalAmount };
}

/** Remaining balance owed on an order. */
export function getRemaining(order: Order): number {
  const paid = Number(order.paidAmount || 0);
  return Math.max(0, Number((order.totalAmount - paid).toFixed(2)));
}

/**
 * Validate an incoming payment amount against the order.
 * Throws HttpError on invalid amounts; returns the remaining balance on success.
 */
export function validatePayment(order: Order, amount: number): { remaining: number } {
  if (!order) throw new HttpError(400, 'Order not found.');
  const remaining = getRemaining(order);
  if (remaining <= 0.001) throw new HttpError(400, 'Order is already fully paid.');

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new HttpError(400, 'Payment amount must be greater than 0.');
  }
  if (amount > remaining + 0.001) {
    throw new HttpError(400, `Amount exceeds remaining balance of ₹${remaining.toFixed(2)}.`);
  }
  return { remaining };
}

/** Equal share of the remaining balance across unpaid guests (rounds to 2dp). */
export function equalShareAmount(remaining: number, unpaidGuests: number): number {
  if (unpaidGuests <= 0) return 0;
  return Number((remaining / unpaidGuests).toFixed(2));
}

export function isPaymentMethod(v: unknown): v is PaymentMethod {
  return typeof v === 'string' && ['upi', 'cash', 'card', 'mastercard', 'apple_pay'].includes(v);
}

export function isSplitType(v: unknown): v is SplitType {
  return typeof v === 'string' && ['full', 'split_equal', 'split_items', 'split_custom'].includes(v);
}
