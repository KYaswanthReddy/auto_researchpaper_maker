import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { createHealthRouter } from './routes/healthRoutes.js';
import { createPaperRouter } from './routes/paperRoutes.js';
import { createTemplateRouter } from './routes/templateRoutes.js';
import { createPlagiarismRouter } from './routes/plagiarismRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(dataStore, { corsOrigin = '*', disableRequestLogs = false } = {}) {
  const app = express();

  app.use(
    cors({
      origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((o) => o.trim()),
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.use(express.json({ limit: '2mb' }));

  if (!disableRequestLogs) {
    app.use(morgan('dev'));
  }

  app.get('/', (_req, res) => {
    res.json({
      name: 'ScholarForge API',
      description: 'Automated Research Paper Maker backend (MERN stack)',
      endpoints: ['/api/health', '/api/papers', '/api/templates', '/api/plagiarism'],
    });
  });

  app.use('/api/health', createHealthRouter(dataStore));
  app.use('/api/templates', createTemplateRouter(dataStore));
  app.use('/api/papers', createPaperRouter(dataStore));
  app.use('/api/plagiarism', createPlagiarismRouter(dataStore));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
