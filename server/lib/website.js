// Serves the built website (client/dist) next to the API.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';

export const WEBSITE_DIR = fileURLToPath(new URL('../../client/dist', import.meta.url));

export const isBuilt = (dir = WEBSITE_DIR) => existsSync(path.join(dir, 'index.html'));

// The page has one small inline script (it sets the theme early). Allowing it by
// its fingerprint keeps every other inline script blocked.
export function inlineScriptHashes(dir = WEBSITE_DIR) {
  if (!isBuilt(dir)) return [];
  const html = readFileSync(path.join(dir, 'index.html'), 'utf8');
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash('sha256').update(code.replace(/\r\n/g, '\n')).digest('base64')}'`);
}

export function website(dir = WEBSITE_DIR) {
  const router = express.Router();
  // Built files have a new name whenever they change, so they can be kept.
  router.use('/assets', express.static(path.join(dir, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }));
  router.use(express.static(dir, { index: false }));
  // Every other address is a page of the app.
  router.get('/{*page}', (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile('index.html', { root: dir, cacheControl: false });
  });
  return router;
}
