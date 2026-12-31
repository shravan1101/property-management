import { Router } from 'express';
import { authController } from '../controllers/auth.js';
import { requireUser } from '../middleware/auth.js';
import { loginLimit } from '../middleware/loginLimit.js';

export function authRouter(config) {
  const router = Router();
  const auth = authController(config);
  const signedIn = requireUser(config);

  router.post('/login', loginLimit(), auth.login);
  router.post('/logout', signedIn, auth.logout);
  router.get('/me', signedIn, auth.me);
  router.put('/password', signedIn, auth.changePassword);
  return router;
}
