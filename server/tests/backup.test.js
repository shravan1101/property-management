import assert from 'node:assert/strict';
import { appendFile, readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { createBackup, listBackups, restoreBackup } from '../lib/backup.js';
import { PASSWORD, signIn, signInBoth, startTestApp } from './helpers.js';

let server;
let admin;
let backups;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpA3wAAAABJRU5ErkJggg==', 'base64');
const snapshot = async () => JSON.stringify(await Promise.all(['owners', 'properties', 'counters'].map((n) => mongoose.connection.db.collection(n).find().sort({ _id: 1 }).toArray())));

before(async () => {
  server = await startTestApp();
  backups = path.join(server.config.uploadDir, '..', `${path.basename(server.config.uploadDir)}-backups`);
  ({ admin } = await signInBoth(server.app));
  const ownerId = (await admin.post('/api/owners').send({ ownerName: 'Zoë', phone: '1', notes: 'line one\nline two' })).body.id;
  await admin.post('/api/properties').send({ propertyName: 'Kept', propertyType: 'House', status: 'Sold', ownerId, location: { city: 'C' }, address: 'A' });
  await admin.post('/api/properties/PROP-0001/media').attach('files', PNG, 'a.png');
});
after(async () => {
  await server.close();
  await rm(backups, { recursive: true, force: true });
});

test('a restore brings back records and files exactly', async () => {
  const original = await snapshot();
  const { folder, counts, files, missing } = await createBackup(server.config, backups);
  assert.deepEqual(counts, { users: 2, owners: 1, properties: 1, counters: 1 });
  assert.equal(files.count, 1);
  assert.deepEqual(missing, []);

  const { ownerId } = { ownerId: (await admin.post('/api/owners').send({ ownerName: 'Later', phone: '2' })).body.id };
  await admin.delete('/api/properties/PROP-0001');
  await admin.post('/api/properties').send({ propertyName: 'Newer', propertyType: 'Land', status: 'Sold', ownerId, location: { city: 'C' }, address: 'A' });

  await restoreBackup(server.config, folder);
  assert.equal(await snapshot(), original);
  assert.equal((await admin.get('/api/auth/me')).status, 401); // everyone logs in again
  admin = await signIn(server.app, 'alex', PASSWORD);
  const { media } = (await admin.get('/api/properties/PROP-0001')).body;
  const image = await admin.get(media[0].url).buffer().parse((res, done) => {
    const chunks = [];
    res.on('data', (c) => chunks.push(c)).on('end', () => done(null, Buffer.concat(chunks)));
  });
  assert.ok(image.body.equals(PNG));
  assert.deepEqual((await readdir(server.config.uploadDir)).sort(), ['properties', 'tmp']);
});

test('a damaged backup is refused before anything changes', async () => {
  const original = await snapshot();
  const { folder } = await createBackup(server.config, backups, '_damaged');
  const file = path.join(folder, 'database', 'owners.jsonl');
  await appendFile(file, (await readFile(file, 'utf8')));
  await assert.rejects(restoreBackup(server.config, folder), /damaged/);

  const second = await createBackup(server.config, backups, '_files-gone');
  await rm(path.join(second.folder, 'files', 'PROP-0001'), { recursive: true });
  await assert.rejects(restoreBackup(server.config, second.folder), /Missing files/);

  await assert.rejects(restoreBackup(server.config, path.join(backups, 'nothing')), /not a complete backup/);
  assert.equal(await snapshot(), original);
});

test('lists complete backups only, newest first, and reports files that are gone', async () => {
  await rm(path.join(server.config.uploadDir, 'properties', 'PROP-0001'), { recursive: true });
  const { missing } = await createBackup(server.config, backups, '_z');
  assert.deepEqual(missing, ['PROP-0001: a.png']);
  const found = await listBackups(backups);
  assert.equal(found.length, 4);
  assert.match(found[0].folder, /_z$/);
});
