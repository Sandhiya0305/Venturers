import express from 'express';
import path from 'path';
import { seedInitialUsers } from './seed.js';
import authRoutes from './routes/auth.js';
import menuRoutes from './routes/menu.js';
import ordersRoutes from './routes/orders.js';
import tablesRoutes from './routes/tables.js';
import inventoryRoutes from './routes/inventory.js';
import staffRoutes from './routes/staff.js';
import aiRoutes from './routes/ai.js';
import waiterCallRoutes from './routes/waiterCalls.js';
import reviewRoutes from './routes/reviews.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(express.json());

  // CORS: required when the frontend is hosted separately from the API.
  // Default (no CORS_ORIGIN) allows all origins — fine for a demo, since auth
  // uses a Bearer token header, never cookies. Set CORS_ORIGIN to a comma-separated
  // allowlist (e.g. "https://app.example.com,https://www.example.com") to restrict it.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowlist = (process.env.CORS_ORIGIN || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const allowAll = allowlist.length === 0;

    if (origin && (allowAll || allowlist.includes(origin))) {
      res.setHeader('Access-Control-Allow-Origin', allowAll ? '*' : origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  // API routers
  app.use('/api/auth', authRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/tables', tablesRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/staff', staffRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/waiter-calls', waiterCallRoutes);
  app.use('/api/reviews', reviewRoutes);

  // Dev-only seed endpoint. In production this route is never registered (404).
  if (process.env.NODE_ENV === 'development') {
    app.post('/api/seed', async (_req, res) => {
      try {
        await seedInitialUsers();
        res.json({ success: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'unknown error';
        console.error('Seed error:', err);
        res.status(500).json({ error: `Seed failed: ${message}` });
      }
    });
  }

  // JSON 404 for any unmatched /api/* path (protects against SPA fallback swallowing API 404s)
  app.use('/api', notFoundHandler);

  // Centralized error handler
  app.use(errorHandler);

  return app;
}

async function startServer() {
  try {
    await seedInitialUsers();
  } catch (err) {
    console.error('Seed failed (continuing startup):', err);
  }

  const app = createApp();
  const PORT = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV === 'development') {
    // Local dev only: Vite dev server with SPA middleware.
    // Lazy import keeps Vite out of the serverless/production bundle entirely.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    // Production: serve the built SPA
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '127.0.0.1', () => {
    console.log(`RestoServe server running on http://127.0.0.1:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}
