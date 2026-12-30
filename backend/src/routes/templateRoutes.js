import { Router } from 'express';
import { createTemplateController } from '../controllers/templateController.js';

export function createTemplateRouter(dataStore) {
  const router = Router();
  const controller = createTemplateController(dataStore);

  router.get('/', controller.list);

  return router;
}
