// The demo: made-up records in their own database and their own upload folder.
// It never reads server/.env, so it can't reach the real ones.
import { randomBytes, randomUUID } from 'node:crypto';
import { copyFile, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { owners, properties, users } from '../demo/data.js';
import { nextPropertyId } from '../models/Counter.js';
import { Owner } from '../models/Owner.js';
import { Property } from '../models/Property.js';
import { User } from '../models/User.js';
import { owner as ownerRules } from '../validation/owner.js';
import { parse } from '../validation/parse.js';
import { property as propertyRules } from '../validation/property.js';
import { prepareUploads, storeFiles, tempDir } from './media.js';
import { createUser } from './users.js';

const MEDIA = fileURLToPath(new URL('../demo/media/', import.meta.url));
const DAY = 24 * 60 * 60 * 1000;
// The tests add their own ending, to leave the demo you are using alone.
const DEMO_DB = /^property_management_demo(_test_\d+)?$/;
const DEMO_FOLDER = /^uploads-demo(-test-\w+)?$/;

// Passwords are written in the code, so only this PC may open the demo.
export const demoEnv = () => ({
  HOST: '127.0.0.1',
  PORT: '5001',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/property_management_demo',
  JWT_SECRET: randomBytes(48).toString('hex'),
  SESSION_HOURS: '12',
  UPLOAD_DIR: 'uploads-demo',
  BACKUP_DIR: '',
});

// Everything that deletes goes through here first.
function assertDemo(config) {
  if (!DEMO_DB.test(mongoose.connection.name ?? '')) throw new Error(`Refusing to change "${mongoose.connection.name}": it is not the demo database.`);
  if (!DEMO_FOLDER.test(path.basename(config.uploadDir))) throw new Error(`Refusing to change ${config.uploadDir}: it is not the demo upload folder.`);
}

// The same mark is kept in the database and in the folder, and written last. If
// they differ, filling was interrupted or the two don't belong together.
const markFile = (config) => path.join(config.uploadDir, 'demo.txt');
const marks = () => mongoose.connection.db.collection('demo');

export async function isFilled(config) {
  const saved = await marks().findOne({ _id: 'mark' });
  const inFolder = await readFile(markFile(config), 'utf8').catch(() => null);
  return Boolean(saved) && saved.value === inFolder;
}

// Uploading moves a file out of the temporary folder, so each one is a copy.
async function addMedia(config, propertyId, names) {
  const files = [];
  for (const name of names) {
    const copy = path.join(tempDir(config), randomUUID());
    await copyFile(path.join(MEDIA, name), copy);
    files.push({ path: copy, originalname: name, size: (await stat(copy)).size });
  }
  return storeFiles(config, propertyId, files);
}

// Empties the demo and fills it again. The records go through the same checks
// as ones typed into the website.
export async function fillDemo(config) {
  assertDemo(config);
  await mongoose.connection.dropDatabase();
  await rm(config.uploadDir, { recursive: true, force: true, maxRetries: 3 });
  await prepareUploads(config);
  await Promise.all([User, Owner, Property].map((model) => model.createIndexes()));

  const now = Date.now();
  const on = (daysAgo) => {
    const date = new Date(now - daysAgo * DAY);
    return { createdAt: date, updatedAt: date };
  };
  const byName = new Map();
  for (const [i, owner] of owners.entries()) {
    const saved = await new Owner({ ...parse(ownerRules, owner), ...on(230 - i) }).save({ timestamps: false });
    byName.set(saved.ownerName, saved);
  }
  for (const { daysAgo, ownerName, media, details } of properties) {
    const owner = byName.get(ownerName);
    const { ownerId, ...data } = parse(propertyRules, { ...details, ownerId: owner.id });
    const propertyId = await nextPropertyId();
    const property = new Property({ ...data, owner: ownerId, propertyId, ...on(daysAgo), media: await addMedia(config, propertyId, media) });
    property.coverMediaId = property.media.find((m) => m.kind === 'image')?._id ?? null;
    await property.save({ timestamps: false });
  }
  await Promise.all(users.map((user) => createUser(user)));

  const value = randomUUID();
  await marks().insertOne({ _id: 'mark', value });
  await writeFile(markFile(config), value);
  return { properties: properties.length, owners: owners.length, users: users.length };
}
