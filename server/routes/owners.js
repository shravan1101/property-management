import { Router } from 'express';
import { createOwner, deleteOwner, getOwner, listOwners, updateOwner } from '../controllers/owners.js';
import { requireAdmin } from '../middleware/auth.js';

export function ownerRouter() {
  const router = Router();
  router.get('/', listOwners);
  router.get('/:id', getOwner);
  router.post('/', requireAdmin, createOwner);
  router.put('/:id', requireAdmin, updateOwner);
  router.delete('/:id', requireAdmin, deleteOwner);
  return router;
}
