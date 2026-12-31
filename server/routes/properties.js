import { Router } from 'express';
import { mediaController } from '../controllers/media.js';
import { createProperty, deleteProperty, getFilters, getProperties, getProperty, updateProperty } from '../controllers/properties.js';
import { MAX_FILES } from '../lib/media.js';
import { findProperty } from '../lib/properties.js';
import { requireAdmin } from '../middleware/auth.js';
import { receive } from '../middleware/upload.js';

// Checked before the upload is read, so nothing is written for a wrong address.
const mustExist = async (req, res, next) => {
  await findProperty(req.params.propertyId);
  next();
};

export function propertyRouter(config) {
  const router = Router();
  const media = mediaController(config);
  router.get('/', getProperties);
  router.get('/filters', getFilters);
  router.get('/:propertyId', getProperty);
  router.post('/', requireAdmin, createProperty);
  router.put('/:propertyId', requireAdmin, updateProperty);
  router.delete('/:propertyId', requireAdmin, deleteProperty(config));

  router.get('/:propertyId/media/:mediaId', media.serve);
  router.post('/:propertyId/media', requireAdmin, mustExist, receive(config, 'files', MAX_FILES), media.add);
  router.put('/:propertyId/media/:mediaId', requireAdmin, mustExist, receive(config, 'file', 1), media.replace);
  router.delete('/:propertyId/media/:mediaId', requireAdmin, media.remove);
  router.put('/:propertyId/cover', requireAdmin, media.setCover);
  return router;
}
