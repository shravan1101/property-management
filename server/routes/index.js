import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';
import { authRouter } from './auth.js';

export function apiRouter(config) {
  const router = Router();
  router.use('/auth', authRouter(config));
  // Everything below needs a signed-in user.
  router.use(requireUser(config));
  return router;
}
