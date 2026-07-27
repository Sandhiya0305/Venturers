let createAppPromise: Promise<typeof import('../server.js').createApp> | null = null;
let seedPromise: Promise<void> | null = null;

async function getCreateApp() {
  if (!createAppPromise) {
    createAppPromise = import('../server.js').then(m => m.createApp);
  }
  return createAppPromise;
}

async function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = import('../server.js').then(m => m.seedInitialUsers()).then(() => {}).catch(() => {});
  }
  return seedPromise;
}

export default async function handler(req, res) {
  try {
    await ensureSeeded();
    const createApp = await getCreateApp();
    const app = createApp();
    return app(req, res);
  } catch (err) {
    console.error('Failed to load server:', err);
    return res.status(500).json({ error: 'Server initialization failed', details: String(err) });
  }
}
