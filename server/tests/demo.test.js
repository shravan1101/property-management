import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { makeZip, privateFiles } from '../../scripts/zip.js';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { loadConfig } from '../config/env.js';
import { DEMO_PASSWORD, owners, properties } from '../demo/data.js';
import { demoEnv, fillDemo, isFilled } from '../lib/demo.js';
import { Property } from '../models/Property.js';
import { signIn } from './helpers.js';

const DB = `property_management_demo_test_${process.pid}`;

test('the demo fills its own database, and only that one', async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'demo-'));
  const config = loadConfig({ ...demoEnv(), MONGODB_URI: `mongodb://127.0.0.1:27017/${DB}`, UPLOAD_DIR: path.join(folder, `uploads-demo-test-${process.pid}`) });
  assert.equal(config.host, '127.0.0.1');
  await connectDatabase(config.mongoUri);
  try {
    assert.equal(await isFilled(config), false);
    assert.deepEqual(await fillDemo(config), { properties: 40, owners: 15, users: 3 });
    assert.equal(await isFilled(config), true);

    const app = createApp(config);
    const admin = await signIn(app, 'demo-admin', DEMO_PASSWORD);
    await signIn(app, 'demo-user', DEMO_PASSWORD);
    await assert.rejects(signIn(app, 'demo-former', DEMO_PASSWORD), /Sign-in failed/);

    const get = async (url) => (await admin.get(url)).body;
    const newest = (await get('/api/properties?limit=1')).items[0];
    assert.deepEqual([newest.propertyId, newest.propertyName], ['PROP-0040', properties.at(-1).details.propertyName]);
    assert.equal((await get('/api/properties?limit=12')).pages, 4);
    assert.equal((await get('/api/owners?limit=10')).pages, 2);
    const filters = await get('/api/properties/filters');
    assert.deepEqual(filters.types, ['Farmhouse', 'Villa', 'Warehouse']);
    assert.deepEqual(filters.statuses, ['On hold', 'Reserved']);
    for (const count of Object.values((await get('/api/dashboard')).byStatus)) assert.ok(count > 0);

    // What Open-the-Demo.md suggests trying finds something.
    for (const query of ['q=house%20mapusa', 'q=villa', 'q=46%20L', 'minPrice=50L&maxPrice=1.5cr']) {
      assert.ok((await get(`/api/properties?${query}`)).total > 0, query);
    }

    // Every picture and the video can be opened, and one owner can be deleted.
    for (const { propertyId, media } of (await get('/api/properties?limit=100')).items) {
      for (const { url, kind } of media) assert.equal((await admin.get(url)).status, 200, `${propertyId} ${kind}`);
    }
    const spare = (await get('/api/owners?limit=100')).items.find((o) => o.ownerName === owners.at(-1).ownerName);
    assert.equal((await admin.delete(`/api/owners/${spare.id}`)).status, 204);

    // Filling again puts back what was changed, without leftovers.
    await admin.delete('/api/properties/PROP-0001');
    await fillDemo(config);
    assert.equal(await Property.countDocuments(), 40);
    assert.equal((await readdir(path.join(config.uploadDir, 'properties'))).length, properties.filter((p) => p.media.length).length);

    // A different folder or database is never emptied.
    await assert.rejects(fillDemo({ ...config, uploadDir: path.join(folder, 'uploads') }), /not the demo upload folder/);
    assert.equal(await Property.countDocuments(), 40);
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
    // Without these, Mongoose makes its collections again after the clean-up below.
    await mongoose.connect(`mongodb://127.0.0.1:27017/property_management_test_${process.pid}_keep`, { autoCreate: false, autoIndex: false });
    await Property.collection.insertOne({ propertyId: 'KEEP' });
    await assert.rejects(fillDemo(config), /not the demo database/);
    assert.equal(await Property.countDocuments(), 1);
  } finally {
    if (mongoose.connection.name !== 'property_management') await mongoose.connection.dropDatabase();
    await disconnectDatabase();
    await rm(folder, { recursive: true, force: true });
  }
});

test('demo contact details can’t reach a real person', () => {
  for (const { phone, email } of owners) {
    assert.match(phone, /^00000 000\d\d$/);
    assert.match(email, /^$|@example\.com$/);
  }
});

// Reads the index at the end of a zip. Names ending in / are folders.
function namesIn(zip) {
  const end = zip.lastIndexOf('PK\x05\x06', undefined, 'latin1');
  const names = [];
  let at = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left -= 1) {
    const [name, extra, comment] = [28, 30, 32].map((offset) => zip.readUInt16LE(at + offset));
    names.push(zip.toString('utf8', at + 46, at + 46 + name).replace('property-management/', ''));
    at += 46 + name + extra + comment;
  }
  return names.filter((name) => name && !name.endsWith('/'));
}

// The copy in the zip has no git, so this can only run in the original.
const inGit = existsSync(fileURLToPath(new URL('../../.git', import.meta.url)));
test('the zip has the demo and nothing private', { skip: !inGit }, async () => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'zip-'));
  try {
    const output = path.join(folder, 'test.zip');
    makeZip(output);
    const names = namesIn(await readFile(output));
    for (const wanted of ['package.json', 'package-lock.json', 'server/server.js', 'client/index.html']) assert.ok(names.includes(wanted), wanted);
    assert.deepEqual(privateFiles(names), []);
    assert.ok(!names.some((name) => /^(backups|node_modules|\.git|\.claude)\//.test(name) || name.endsWith('.pdf')));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
  assert.deepEqual(
    privateFiles(['server/.env', 'server/.env.example', 'server/.env.local', 'backups/a/database/users.jsonl', 'server/uploads/properties/PROP-0001/a.jpg', 'server/uploads/.gitkeep', 'server/uploads-demo/demo.txt', 'README.md']),
    ['server/.env', 'server/.env.local', 'backups/a/database/users.jsonl', 'server/uploads/properties/PROP-0001/a.jpg', 'server/uploads-demo/demo.txt'],
  );
});
