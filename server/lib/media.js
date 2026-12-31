// Uploaded files live in <uploads>/properties/PROP-0001/{images,videos}/ under
// names the server makes up. New files wait in <uploads>/tmp until checked.
import { randomUUID } from 'node:crypto';
import { mkdir, open, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileTypeFromFile } from 'file-type';
import { HttpError } from '../middleware/errors.js';

export const LIMITS = { image: 10 * 1024 * 1024, video: 500 * 1024 * 1024 };
export const MAX_FILES = 20;

const TYPES = {
  'image/jpeg': { kind: 'image', ext: 'jpg' },
  'image/png': { kind: 'image', ext: 'png' },
  'image/webp': { kind: 'image', ext: 'webp' },
  'video/mp4': { kind: 'video', ext: 'mp4' },
  'video/webm': { kind: 'video', ext: 'webm' },
};
export const WRONG_TYPE = 'Use JPG, PNG or WebP for photos, and MP4 or WebM for videos.';

export const tempDir = (config) => path.join(config.uploadDir, 'tmp');

// Anything left in tmp is from an upload that never finished.
export async function prepareUploads(config) {
  await rm(tempDir(config), { recursive: true, force: true });
  await mkdir(tempDir(config), { recursive: true });
}

const tooBig = (kind) => `${kind === 'image' ? 'Images' : 'Videos'} must be ${LIMITS[kind] / 1024 / 1024} MB or smaller.`;

// The type comes from the file's contents, not from its name or what the browser said.
async function inspect(file) {
  const detected = await fileTypeFromFile(file.path);
  const type = detected && TYPES[detected.mime];
  if (!type) throw new HttpError(400, `${file.originalname}: ${WRONG_TYPE}`);
  if (file.size > LIMITS[type.kind]) throw new HttpError(400, `${file.originalname}: ${tooBig(type.kind)}`);
  return { ...type, mimeType: detected.mime };
}

export const fullPath = (config, relativePath) => path.join(config.uploadDir, relativePath);

const remove = (target) => rm(target, { recursive: true, force: true, maxRetries: 3 });

export const removeFiles = (config, relativePaths) =>
  Promise.all(relativePaths.map((p) => remove(fullPath(config, p)).catch((error) => console.error(error))));

export const removePropertyFolder = (config, propertyId) => removeFiles(config, [`properties/${propertyId}`]);

export const removeTemp = (files) => Promise.all(files.map((f) => remove(f.path).catch(() => {})));

// Checks every file first, then moves them all. Returns the records to save.
export async function storeFiles(config, propertyId, files) {
  const checked = [];
  for (const file of files) checked.push({ file, ...(await inspect(file)) });

  const stored = [];
  try {
    for (const { file, kind, ext, mimeType } of checked) {
      const filename = `${randomUUID()}.${ext}`;
      const relativePath = `properties/${propertyId}/${kind}s/${filename}`;
      await mkdir(path.dirname(fullPath(config, relativePath)), { recursive: true });
      await rename(file.path, fullPath(config, relativePath));
      stored.push({ kind, filename, relativePath, mimeType, size: file.size, originalName: file.originalname.slice(-255) });
    }
  } catch (error) {
    await removeFiles(config, stored.map((s) => s.relativePath));
    throw error;
  }
  return stored;
}

export async function fileExists(target) {
  try {
    await (await open(target, 'r')).close();
    return true;
  } catch {
    return false;
  }
}
