import { Router } from 'express';
import { createPlagiarismController } from '../controllers/plagiarismController.js';
import { validatePlagiarismInput } from '../middleware/validatePlagiarism.js';

export function createPlagiarismRouter(dataStore) {
  const router = Router();
  const controller = createPlagiarismController(dataStore);

  router.post('/check', validatePlagiarismInput, controller.check);
  router.get('/reports', controller.listReports);
  router.get('/reports/:id', controller.getReportById);
  router.get('/reports/:id/export', controller.exportReport);
  router.delete('/reports/:id', controller.deleteReport);

  return router;
}
