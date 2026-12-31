import { Router } from 'express';
import { requireUser } from '../middleware/auth.js';
import { authRouter } from './auth.js';
import { ownerRouter } from './owners.js';
import { userRouter } from './users.js';

export function apiRouter(config) {
  const router = Router();
  router.use('/auth', authRouter(config));
  // Everything below needs a signed-in user.
  router.use(requireUser(config));
  router.use('/owners', ownerRouter());
  router.use('/users', userRouter(config));
  return router;
}
