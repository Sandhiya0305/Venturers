import { Router } from 'express';
import { GoogleGenAI } from '@google/genai';
import { getOrders, getInventory, getMenuItems } from '../../src/db/index.js';
import { HttpError } from '../middleware/errorHandler.js';

const router = Router();

const FALLBACK_MESSAGE = 'AI service unavailable. Please try again later.';
const GEMINI_MODEL = 'gemini-2.0-flash';

function aiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return !!key && key !== 'MY_GEMINI_API_KEY';
}

function parseModelJson(text: string): unknown {
  return JSON.parse(text.replace(/```json/g, '').replace(/```/g, '').trim());
}

// POST /api/ai/forecast
router.post('/forecast', async (_req, res, next) => {
  try {
    if (!aiConfigured()) {
      return res.json({ success: true, source: 'fallback', message: FALLBACK_MESSAGE, forecast: [] });
    }

    const [orders, inventory, menu] = await Promise.all([getOrders(), getInventory(), getMenuItems()]);

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `Analyze current restaurant state:
Orders in progress: ${JSON.stringify(orders.map((o) => ({ table: o.tableNumber, items: o.items.map((i) => i.name) })))}
Inventory status: ${JSON.stringify(inventory.map((i) => ({ name: i.name, qty: i.quantity, unit: i.unit, threshold: i.minThreshold })))}
Popular menu items: ${JSON.stringify(menu.filter((m) => m.popular).map((m) => m.name))}

Return JSON array with 3 forecast items containing: menuItemId, dishName, predictedOrdersNext3Hours (number), stockStatus ("Optimal" | "Risk of Stockout" | "High Demand Alert"), recommendation (string). Format as raw JSON array without markdown formatting.`;

    const response = await ai.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const forecast = parseModelJson(response.text || '');
    if (!Array.isArray(forecast)) throw new HttpError(500, 'AI returned an invalid forecast.');
    res.json({ success: true, source: GEMINI_MODEL, forecast });
  } catch (err) {
    console.error('Gemini forecast error:', err);
    res.json({ success: true, source: 'fallback', message: FALLBACK_MESSAGE, forecast: [] });
  }
});

async function pairSuggestions(routerBody: Record<string, unknown>) {
  const cartItems = Array.isArray(routerBody.cartItems) ? routerBody.cartItems : [];
  const cartNames = cartItems.map((c: any) => c?.name || c?.dishName).filter(Boolean);
  const cartIds = cartItems.map((c: any) => c?.id || c?.menuItemId).filter(Boolean);
  const menu = await getMenuItems();

  // Honest local suggestions: real menu items from the DB, clearly labeled as fallback
  const fallback = () => {
    const pairingItems = menu.filter(
      (m) => m.isAvailable && !cartIds.includes(m.id) && (m.category === 'Artisanal Beverages' || m.category === 'Desserts')
    );
    const selected = pairingItems.length >= 2
      ? pairingItems.slice(0, 2)
      : menu.filter((m) => m.isAvailable && !cartIds.includes(m.id) && m.popular).slice(0, 2);

    return selected.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      category: item.category,
      reason: item.category === 'Artisanal Beverages'
        ? `Handcrafted pairing to elevate the rich flavors of ${cartNames[0] || 'your chosen entree'}.`
        : `Decadent artisanal dessert to perfectly round out your dining experience.`
    }));
  };

  if (!aiConfigured()) {
    return { success: true, source: 'fallback', message: FALLBACK_MESSAGE, suggestions: fallback() };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const prompt = `Selected customer cart items: ${JSON.stringify(cartNames.length ? cartNames : ['Fine Dining Meal'])}
Available restaurant menu for pairings: ${JSON.stringify(menu.map((m) => ({ id: m.id, name: m.name, category: m.category, price: m.price, description: m.description })))}

Recommend 2 perfect beverage or dessert pairings from the menu. Return raw JSON array of objects with exact keys: id, name, price, category, reason. No markdown code blocks.`;

  const response = await ai.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
  const suggestions = parseModelJson(response.text || '');
  if (Array.isArray(suggestions) && suggestions.length > 0) {
    return { success: true, source: GEMINI_MODEL, suggestions };
  }
  return { success: true, source: 'fallback', message: FALLBACK_MESSAGE, suggestions: fallback() };
}

// POST /api/ai/pair
router.post('/pair', async (req, res) => {
  try {
    const result = await pairSuggestions(req.body || {});
    res.json(result);
  } catch (err) {
    console.error('AI pairing error:', err);
    res.json({ success: true, source: 'fallback', message: FALLBACK_MESSAGE, suggestions: [] });
  }
});

// POST /api/ai/recommendations  (legacy alias used by the existing AIPairingModal)
router.post('/recommendations', async (req, res) => {
  try {
    const result = await pairSuggestions(req.body || {});
    res.json(result);
  } catch (err) {
    console.error('AI pairing error:', err);
    res.json({ success: true, source: 'fallback', message: FALLBACK_MESSAGE, suggestions: [] });
  }
});

// POST /api/ai/ask-chef
router.post('/ask-chef', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' && req.body.query.trim() ? req.body.query.trim() : '';
    if (!query) return res.status(400).json({ error: 'Query is required.' });

    if (!aiConfigured()) {
      return res.json({ success: true, source: 'fallback', message: FALLBACK_MESSAGE, answer: FALLBACK_MESSAGE });
    }

    let orders: Awaited<ReturnType<typeof getOrders>> = [];
    let inventory: Awaited<ReturnType<typeof getInventory>> = [];
    let menu: Awaited<ReturnType<typeof getMenuItems>> = [];
    try {
      [orders, inventory, menu] = await Promise.all([
        getOrders().catch(() => []),
        getInventory().catch(() => []),
        getMenuItems().catch(() => [])
      ]);
    } catch { /* data fetch failed */ }

    const safeOrders = orders.map((o) => ({
      table: o.tableNumber || '?',
      status: o.status || '?',
      items: o.items.map((i) => `${i.name || 'Item'} x${i.quantity || 1}`)
    }));
    const safeInventory = inventory.map((i) => ({
      name: i.name,
      qty: i.quantity,
      unit: i.unit,
      threshold: i.minThreshold
    }));
    const safeMenu = menu.map((m) => ({
      name: m.name,
      category: m.category,
      price: m.price,
      popular: !!m.popular,
      available: m.isAvailable
    }));

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `You are a Michelin-star executive chef and restaurant operations consultant. Answer the following question based on the live restaurant data provided.

Restaurant state:
- Active orders: ${JSON.stringify(safeOrders)}
- Inventory levels: ${JSON.stringify(safeInventory)}
- Menu items with pricing: ${JSON.stringify(safeMenu)}

Question: ${query}

Provide actionable, specific advice. Keep response concise (3-5 sentences).`;

    const response = await ai.models.generateContent({ model: GEMINI_MODEL, contents: prompt });
    const answer = response.text || FALLBACK_MESSAGE;
    res.json({ success: true, source: GEMINI_MODEL, answer });
  } catch (err) {
    console.error('Gemini chef advisor error:', err);
    res.json({ success: true, source: 'fallback', message: FALLBACK_MESSAGE, answer: FALLBACK_MESSAGE });
  }
});

export default router;
