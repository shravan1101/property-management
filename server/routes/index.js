import { Router } from 'express';
import { getDashboard } from '../controllers/properties.js';
import { requireUser } from '../middleware/auth.js';
import { authRouter } from './auth.js';
import { ownerRouter } from './owners.js';
import { propertyRouter } from './properties.js';
import { userRouter } from './users.js';

export function apiRouter(config) {
  const router = Router();
  router.use('/auth', authRouter(config));
  // Everything below needs a signed-in user.
  router.use(requireUser(config));
  router.get('/dashboard', getDashboard);
  router.use('/properties', propertyRouter(config));
  router.use('/owners', ownerRouter());
  router.use('/users', userRouter(config));
  return router;
}
