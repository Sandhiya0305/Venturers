import { createApp, seedInitialUsers } from '../server.js';

const app = createApp();
seedInitialUsers().catch(console.error);

export default app;
