import { Router } from 'express';
import { createProperty, deleteProperty, getFilters, getProperties, getProperty, updateProperty } from '../controllers/properties.js';
import { requireAdmin } from '../middleware/auth.js';

export function propertyRouter() {
  const router = Router();
  router.get('/', getProperties);
  router.get('/filters', getFilters);
  router.get('/:propertyId', getProperty);
  router.post('/', requireAdmin, createProperty);
  router.put('/:propertyId', requireAdmin, updateProperty);
  router.delete('/:propertyId', requireAdmin, deleteProperty);
  return router;
}
