import { Router } from 'express';

export function createHealthRouter(dataStore) {
  const router = Router();

  router.get('/', (_req, res) => {
    const status = dataStore.getStatus();
    res.json({
      ok: true,
      service: 'scholarforge-backend',
      timestamp: new Date().toISOString(),
      database: status,
    });
  });

  return router;
}
