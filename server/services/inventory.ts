import { getInventory, updateInventoryItem } from '../../src/db/index.js';
import type { InventoryItem, OrderItem } from '../../src/types.js';

/**
 * Find the best-matching inventory record for an order item by fuzzy name match.
 * Matches on shared significant words (>= 3 chars) between item and inventory names,
 * so "A5 Wagyu Ribeye Steak" decrements "A5 Wagyu Beef Cuts".
 */
function findBestInventoryMatch(inventory: InventoryItem[], itemName: string): InventoryItem | null {
  const tokens = itemName
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  let best: InventoryItem | null = null;
  let bestScore = 0;

  for (const inv of inventory) {
    const invName = inv.name.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (invName.includes(t)) score += t.length;
    }
    if (score > bestScore) {
      bestScore = score;
      best = inv;
    }
  }

  return bestScore > 0 ? best : null;
}

/**
 * Decrement inventory stock for each order item. Never goes below 0.
 * Items with no matching inventory record are reported as skipped (not an error).
 */
export async function decrementForOrder(orderItems: OrderItem[]): Promise<{
  decremented: number;
  skipped: string[];
}> {
  const inventory = await getInventory();
  const skipped: string[] = [];
  let decremented = 0;

  for (const item of orderItems) {
    const match = findBestInventoryMatch(inventory, item.name);
    if (!match) {
      skipped.push(item.name);
      continue;
    }

    const quantity = Math.max(0, Number(item.quantity) || 0);
    if (quantity <= 0) continue;

    const newQuantity = Math.max(0, Number((match.quantity - quantity).toFixed(2)));
    await updateInventoryItem(match.id, { quantity: newQuantity });
    decremented += 1;
  }

  return { decremented, skipped };
}
