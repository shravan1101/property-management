import { Router } from 'express';
import { userController } from '../controllers/users.js';
import { requireAdmin } from '../middleware/auth.js';

export function userRouter(config) {
  const router = Router();
  const users = userController(config);
  router.use(requireAdmin);
  router.get('/', users.list);
  router.post('/', users.create);
  router.put('/:id', users.update);
  router.delete('/:id', users.remove);
  return router;
}
