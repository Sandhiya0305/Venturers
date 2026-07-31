import { createApp } from '../server/index.js';
import { seedInitialUsers } from '../server/seed.js';

const app = createApp();
seedInitialUsers().catch(console.error);

export default app;
