import express from 'express';
import cookieParser from 'cookie-parser';
import { isBuilt, website } from './lib/website.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { noStore, securityHeaders } from './middleware/security.js';
import { apiRouter } from './routes/index.js';

// Builds the app without listening, so tests can use it too.
export function createApp(config) {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders());
  app.use('/api', noStore, express.json({ limit: '100kb' }), cookieParser(), apiRouter(config), notFound);
  if (isBuilt()) app.use(website());
  app.use(errorHandler);
  return app;
}
