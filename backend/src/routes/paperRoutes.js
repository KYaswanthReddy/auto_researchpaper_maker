import { Router } from 'express';
import { createPaperController } from '../controllers/paperController.js';
import { validateGenerateInput, validatePaperPayload } from '../middleware/validatePaper.js';

export function createPaperRouter(dataStore) {
  const router = Router();
  const controller = createPaperController(dataStore);

  router.get('/', controller.list);
  router.get('/stats', controller.getStats);
  router.get('/logs', controller.listLogs);
  router.post('/generate', validateGenerateInput, controller.generate);
  router.post('/', validatePaperPayload, controller.create);
  router.get('/:id', controller.getById);
  router.put('/:id', validatePaperPayload, controller.update);
  router.patch('/:id', validatePaperPayload, controller.update);
  router.delete('/:id', controller.remove);
  router.post('/:id/sections/:sectionId/regenerate', controller.regenerateSection);
  router.post('/:id/references/suggest', controller.suggestReferences);
  router.get('/:id/export', controller.exportPaper);

  return router;
}
