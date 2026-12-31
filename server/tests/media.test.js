import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { LIMITS } from '../lib/media.js';
import { signInBoth, startTestApp } from './helpers.js';

let server;
let admin;
let user;

// Just enough of each format for its type to be recognised.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpA3wAAAABJRU5ErkJggg==', 'base64');
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), Buffer.from('JFIF\0'), Buffer.alloc(64)]);
let webm;

const files = async () =>
  (await readdir(server.config.uploadDir, { recursive: true, withFileTypes: true }))
    .filter((e) => e.isFile())
    .map((e) => path.relative(server.config.uploadDir, path.join(e.parentPath, e.name)).replaceAll('\\', '/'))
    .sort();
const base = '/api/properties/PROP-0001';
const binary = (res, done) => {
  const chunks = [];
  res.on('data', (c) => chunks.push(c));
  res.on('end', () => done(null, Buffer.concat(chunks)));
};

before(async () => {
  webm = await readFile(new URL('../../client/src/assets/garden-tour.webm', import.meta.url));
  server = await startTestApp();
  ({ admin, user } = await signInBoth(server.app));
  const ownerId = (await admin.post('/api/owners').send({ ownerName: 'O', phone: '1' })).body.id;
  await admin.post('/api/properties').send({ propertyName: 'P', propertyType: 'House', status: 'Sold', ownerId, location: { city: 'C' }, address: 'A' });
});
after(() => server.close());

test('uploads are stored under new names and the first photo is the main one', async () => {
  const res = await admin.post(`${base}/media`)
    .attach('files', webm, { filename: 'tour.webm', contentType: 'video/webm' })
    .attach('files', PNG, { filename: '../../façade.png', contentType: 'image/png' });
  assert.equal(res.status, 201, res.body.message);
  const [video, image] = res.body.media;
  assert.deepEqual([video.kind, image.kind], ['video', 'image']);
  assert.equal(image.originalName, 'façade.png');
  assert.equal(image.relativePath, undefined);
  assert.equal(image.filename, undefined);
  assert.equal(res.body.coverMediaId, image.id);

  const stored = await files();
  assert.equal(stored.length, 2);
  assert.match(stored[0], /^properties\/PROP-0001\/images\/[0-9a-f-]{36}\.png$/);
  assert.match(stored[1], /^properties\/PROP-0001\/videos\/[0-9a-f-]{36}\.webm$/);
});

test('a file is judged by its contents, and one bad file refuses them all', async () => {
  const before = await files();
  const fake = await admin.post(`${base}/media`)
    .attach('files', PNG, 'ok.png')
    .attach('files', Buffer.from('<script>alert(1)</script>'), { filename: 'evil.jpg', contentType: 'image/jpeg' });
  assert.equal(fake.status, 400);
  assert.match(fake.body.message, /^evil\.jpg: Use JPG/);

  const huge = Buffer.concat([PNG, Buffer.alloc(LIMITS.image)]);
  const big = await admin.post(`${base}/media`).attach('files', huge, 'big.png');
  assert.equal(big.status, 400);
  assert.match(big.body.message, /10 MB/);

  assert.equal((await admin.post(`${base}/media`)).status, 400);
  assert.equal((await admin.post(`${base}/media`).attach('wrong', PNG, 'a.png')).status, 400);
  assert.equal((await admin.post('/api/properties/PROP-0099/media').attach('files', PNG, 'a.png')).status, 404);
  assert.deepEqual(await files(), before);
});

test('only signed-in users get files, and video can be read in parts', async () => {
  const [video, image] = (await user.get(base)).body.media;
  const url = `${base}/media/${video.id}`;
  assert.equal((await request(server.app).get(url)).status, 401);

  const whole = await user.get(url).buffer().parse(binary);
  assert.equal(whole.status, 200);
  assert.equal(whole.headers['content-type'], 'video/webm');
  assert.equal(whole.headers['accept-ranges'], 'bytes');
  assert.equal(whole.headers['cache-control'], 'private, no-cache');
  assert.ok(whole.body.equals(webm));

  const part = await user.get(url).set('Range', 'bytes=100-199').buffer().parse(binary);
  assert.equal(part.status, 206);
  assert.equal(part.headers['content-range'], `bytes 100-199/${webm.length}`);
  assert.ok(part.body.equals(webm.subarray(100, 200)));
  assert.equal((await user.get(url).set('Range', `bytes=${webm.length + 10}-`)).status, 416);

  assert.equal((await user.get(`${base}/media/${image.id}`)).headers['content-type'], 'image/png');
  assert.equal((await user.get(`${base}/media/${'a'.repeat(24)}`)).status, 404);
  assert.equal((await user.get(`${base}/media/..%2F..%2Fserver.js`)).status, 404);
});

test('regular users cannot change files', async () => {
  const [video] = (await user.get(base)).body.media;
  const before = await files();
  assert.equal((await user.post(`${base}/media`).attach('files', PNG, 'a.png')).status, 403);
  assert.equal((await user.put(`${base}/media/${video.id}`).attach('file', PNG, 'a.png')).status, 403);
  assert.equal((await user.delete(`${base}/media/${video.id}`)).status, 403);
  assert.equal((await user.put(`${base}/cover`).send({ mediaId: video.id })).status, 403);
  assert.deepEqual(await files(), before);
});

test('choosing, replacing and deleting keep the main image right', async () => {
  const added = (await admin.post(`${base}/media`).attach('files', JPG, 'second.jpg')).body;
  const [video, first, second] = added.media;
  assert.equal((await admin.put(`${base}/cover`).send({ mediaId: video.id })).status, 400);
  assert.equal((await admin.put(`${base}/cover`).send({ mediaId: second.id })).body.coverMediaId, second.id);

  const old = await files();
  const replaced = (await admin.put(`${base}/media/${second.id}`).attach('file', PNG, 'new.png')).body;
  assert.equal(replaced.media[2].id, second.id);
  assert.equal(replaced.media[2].originalName, 'new.png');
  assert.equal(replaced.coverMediaId, second.id);
  assert.equal((await files()).length, old.length);
  assert.notDeepEqual(await files(), old);
  assert.equal((await admin.put(`${base}/media/${'a'.repeat(24)}`).attach('file', PNG, 'x.png')).status, 404);

  assert.equal((await admin.delete(`${base}/media/${second.id}`)).body.coverMediaId, first.id);
  assert.equal((await admin.delete(`${base}/media/${first.id}`)).body.coverMediaId, null);
  assert.equal((await files()).length, 1);
});

test('deleting a property deletes its files', async () => {
  assert.equal((await admin.delete(base)).status, 204);
  assert.deepEqual(await files(), []);
});
