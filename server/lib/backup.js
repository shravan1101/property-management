// A backup is a folder: database/*.jsonl (one record per line), files/ (photos
// and videos) and manifest.json, which is written last.
import { createReadStream, createWriteStream } from 'node:fs';
import { cp, mkdir, readdir, readFile, rename, rm, stat, statfs, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import mongoose from 'mongoose';
import '../models/Counter.js';
import '../models/Owner.js';
import '../models/Property.js';
import '../models/User.js';

const COLLECTIONS = ['users', 'owners', 'properties', 'counters'];
const FORMAT = 1;
const { EJSON } = mongoose.mongo.BSON;

const collection = (name) => mongoose.connection.db.collection(name);
const filesDir = (config) => path.join(config.uploadDir, 'properties');
const exists = (target) => stat(target).then(() => true, () => false);

async function folderSize(dir) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true }).catch(() => []);
  const sizes = await Promise.all(entries.filter((e) => e.isFile()).map((e) => stat(path.join(e.parentPath, e.name)).then((s) => s.size)));
  return { count: sizes.length, bytes: sizes.reduce((sum, size) => sum + size, 0) };
}

async function assertRoom(target, bytes) {
  const { bavail, bsize } = await statfs(target);
  if (bavail * bsize < bytes * 1.05 + 50_000_000) throw new Error(`There isn't enough free space in ${target}.`);
}

async function* lines(file) {
  for await (const line of readline.createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })) {
    if (line) yield EJSON.parse(line, { relaxed: false });
  }
}

// Every photo and video the records mention, checked against the files in the backup.
async function missingFiles(folder) {
  const missing = [];
  for await (const property of lines(path.join(folder, 'database', 'properties.jsonl'))) {
    for (const media of property.media ?? []) {
      const file = path.join(folder, 'files', path.relative('properties', media.relativePath));
      if (!(await exists(file))) missing.push(`${property.propertyId}: ${media.originalName}`);
    }
  }
  return missing;
}

const stamp = () => {
  const d = new Date();
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`;
};

export async function createBackup(config, destination, label = '') {
  await mkdir(destination, { recursive: true });
  const size = await folderSize(filesDir(config));
  await assertRoom(destination, size.bytes);

  // It only gets its final name when complete.
  const folder = path.join(destination, `${stamp()}${label}`);
  const partial = `${folder}.partial`;
  await mkdir(path.join(partial, 'database'), { recursive: true });
  try {
    // Records first: a file added meanwhile is extra, never missing.
    const counts = {};
    for (const name of COLLECTIONS) {
      counts[name] = 0;
      const toLines = async function* toLines(records) {
        for await (const record of records) {
          counts[name] += 1;
          yield `${EJSON.stringify(record, { relaxed: false })}\n`;
        }
      };
      await pipeline(Readable.from(toLines(collection(name).find())), createWriteStream(path.join(partial, 'database', `${name}.jsonl`)));
    }
    if (await exists(filesDir(config))) await cp(filesDir(config), path.join(partial, 'files'), { recursive: true });
    else await mkdir(path.join(partial, 'files'));

    const missing = await missingFiles(partial);
    const files = await folderSize(path.join(partial, 'files'));
    await writeFile(path.join(partial, 'manifest.json'), JSON.stringify({ format: FORMAT, createdAt: new Date(), counts, files, missing }, null, 2));
    await rename(partial, folder);
    return { folder, counts, files, missing };
  } catch (error) {
    await rm(partial, { recursive: true, force: true });
    throw error;
  }
}

export async function readBackup(folder) {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(path.join(folder, 'manifest.json'), 'utf8'));
  } catch {
    throw new Error(`${folder} is not a complete backup.`);
  }
  if (manifest.format !== FORMAT) throw new Error('This backup was made by a different version of the app.');
  return { folder, ...manifest };
}

// Newest first.
export async function listBackups(destination) {
  const names = (await readdir(destination).catch(() => [])).sort().reverse();
  const found = await Promise.all(names.map((name) => readBackup(path.join(destination, name)).catch(() => null)));
  return found.filter(Boolean);
}

// Replaces all records and files with the backup's. The backup is read and
// checked in full before anything is changed.
export async function restoreBackup(config, folder) {
  const { counts, files, missing } = await readBackup(folder);
  const records = {};
  for (const name of COLLECTIONS) {
    records[name] = [];
    for await (const record of lines(path.join(folder, 'database', `${name}.jsonl`))) records[name].push(record);
    if (records[name].length !== counts[name]) throw new Error(`The backup is damaged: ${name} should have ${counts[name]} records but has ${records[name].length}.`);
  }
  if (!records.users.some((u) => u.role === 'admin' && u.isActive)) throw new Error('This backup has no active admin, so nobody could manage the app after restoring it.');
  const nowMissing = await missingFiles(folder);
  if (nowMissing.length > missing.length) throw new Error(`The backup is damaged. Missing files:\n  ${nowMissing.join('\n  ')}`);

  const current = filesDir(config);
  const incoming = path.join(config.uploadDir, 'restore-new');
  const previous = path.join(config.uploadDir, 'restore-old');
  await rm(incoming, { recursive: true, force: true });
  await mkdir(config.uploadDir, { recursive: true });
  await assertRoom(config.uploadDir, files.bytes);
  await cp(path.join(folder, 'files'), incoming, { recursive: true });

  for (const name of COLLECTIONS) {
    await collection(name).deleteMany({});
    if (records[name].length) await collection(name).insertMany(records[name]);
  }
  // Logins from before the restore stop working.
  await collection('users').updateMany({}, { $inc: { tokenVersion: 1000 } });

  await rm(previous, { recursive: true, force: true });
  if (await exists(current)) await rename(current, previous);
  await rename(incoming, current);
  await rm(previous, { recursive: true, force: true });
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
  return { counts, files, missing };
}
