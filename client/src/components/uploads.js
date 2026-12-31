// The list of photos and videos being edited. Nothing is sent until you save.
import { mediaUrl } from '../api/media.js';

const RULES = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp'], limit: 10, label: 'Images' },
  video: { types: ['video/mp4', 'video/webm'], limit: 500, label: 'Videos' },
};
export const ACCEPT = [...RULES.image.types, ...RULES.video.types].join(',');

export const sizeText = (bytes) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

// The server checks the file's contents too; this is only to tell people early.
export function checkFile(file) {
  const kind = Object.keys(RULES).find((k) => RULES[k].types.includes(file.type));
  if (!kind) return { reason: 'Use JPG, PNG or WebP for photos, and MP4 or WebM for videos.' };
  const { limit, label } = RULES[kind];
  if (file.size > limit * 1024 * 1024) return { reason: `${label} must be ${limit} MB or smaller.` };
  return { kind };
}

let nextKey = 0;

export const existingItem = (media) => ({ ...media, key: media.id, mediaId: media.id, src: mediaUrl(media), pending: false });

export function newItem(file, kind) {
  const url = URL.createObjectURL(file);
  nextKey += 1;
  return { key: `new-${nextKey}`, mediaId: null, pending: true, kind, url, src: url, originalName: file.name, mimeType: file.type, size: file.size };
}

// What the API stores about a file.
export const recordOf = ({ kind, url, originalName, mimeType, size }) => ({ kind, url, originalName, mimeType, size });

// The chosen main image, or the first photo if that one has gone.
export const coverItem = (items, coverKey) =>
  items.find((i) => i.key === coverKey && i.kind === 'image') ?? items.find((i) => i.kind === 'image');
