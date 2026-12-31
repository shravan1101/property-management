import { oneAtATime } from '../lib/lock.js';
import { fileExists, fullPath, removeFiles, removeTemp, storeFiles } from '../lib/media.js';
import { findProperty } from '../lib/properties.js';
import { isId } from '../lib/query.js';
import { HttpError } from '../middleware/errors.js';

function findMedia(property, mediaId) {
  const media = isId(mediaId) && property.media.id(mediaId);
  if (!media) throw new HttpError(404, 'File not found.');
  return media;
}

// The main image is always a photo, or nothing if there are none.
function fixCover(property) {
  const current = property.coverMediaId && property.media.id(property.coverMediaId);
  if (current?.kind !== 'image') property.coverMediaId = property.media.find((m) => m.kind === 'image')?._id ?? null;
}

export function mediaController(config) {
  // Stores the uploaded files and saves the change. If anything fails, neither stays.
  async function withUploads(req, change) {
    try {
      return await oneAtATime(async () => {
        const property = await findProperty(req.params.propertyId);
        const obsolete = change.check?.(property) ?? [];
        const stored = await storeFiles(config, property.propertyId, req.files);
        try {
          change.apply(property, stored);
          fixCover(property);
          await property.save();
        } catch (error) {
          await removeFiles(config, stored.map((s) => s.relativePath));
          throw error;
        }
        await removeFiles(config, obsolete);
        return property;
      });
    } finally {
      await removeTemp(req.files);
    }
  }

  return {
    async add(req, res) {
      const property = await withUploads(req, { apply: (p, stored) => p.media.push(...stored) });
      res.status(201).json(property.toPublic());
    },

    // The record keeps its ID; the file behind it changes.
    async replace(req, res) {
      const property = await withUploads(req, {
        check: (p) => [findMedia(p, req.params.mediaId).relativePath],
        apply: (p, [file]) => findMedia(p, req.params.mediaId).set({ ...file, uploadedAt: new Date() }),
      });
      res.json(property.toPublic());
    },

    async remove(req, res) {
      const property = await oneAtATime(async () => {
        const found = await findProperty(req.params.propertyId);
        const { relativePath } = findMedia(found, req.params.mediaId);
        found.media.pull(req.params.mediaId);
        fixCover(found);
        await found.save();
        await removeFiles(config, [relativePath]);
        return found;
      });
      res.json(property.toPublic());
    },

    async setCover(req, res) {
      const property = await oneAtATime(async () => {
        const found = await findProperty(req.params.propertyId);
        const media = findMedia(found, String(req.body?.mediaId));
        if (media.kind !== 'image') throw new HttpError(400, 'The main image must be a photo.');
        found.coverMediaId = media._id;
        return found.save();
      });
      res.json(property.toPublic());
    },

    // Only reached by a signed-in user. sendFile handles Range, so videos can seek.
    async serve(req, res, next) {
      const media = findMedia(await findProperty(req.params.propertyId), req.params.mediaId);
      if (!(await fileExists(fullPath(config, media.relativePath)))) throw new HttpError(404, 'File not found.');
      res.set('Cache-Control', 'private, no-cache');
      const options = { root: config.uploadDir, cacheControl: false, headers: { 'Content-Type': media.mimeType } };
      res.sendFile(media.relativePath, options, (error) => {
        // A player that seeks or closes drops the connection; that is normal.
        if (!error || res.headersSent) return;
        if (error.status !== 416) return next(error);
        res.set(error.headers ?? {});
        next(new HttpError(416, 'That part of the file does not exist.'));
      });
    },
  };
}
