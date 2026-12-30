import 'dotenv/config';
import { createApp } from './app.js';
import { DataStore } from './repositories/dataStore.js';

const PORT = Number(process.env.PORT || 5001);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const STORAGE_MODE = process.env.STORAGE_MODE || 'auto';
const ALLOW_MEMORY_FALLBACK = process.env.ALLOW_MEMORY_FALLBACK !== 'false';
const MONGODB_URI = process.env.MONGODB_URI;

async function startServer() {
  const dataStore = new DataStore();
  await dataStore.init({
    storageMode: STORAGE_MODE,
    allowMemoryFallback: ALLOW_MEMORY_FALLBACK,
    mongoUri: MONGODB_URI,
  });

  const app = createApp(dataStore, { corsOrigin: CORS_ORIGIN });

  const server = app.listen(PORT, () => {
    const status = dataStore.getStatus();
    console.log(`[server] ScholarForge API listening on http://localhost:${PORT} (storage: ${status.mode})`);
  });

  const shutdown = async () => {
    console.log('\n[server] Shutting down gracefully...');
    server.close(async () => {
      await dataStore.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', err.message);
  process.exit(1);
});
