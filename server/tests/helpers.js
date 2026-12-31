// Tests use their own database and a temporary upload folder, never real data.
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { loadConfig } from '../config/env.js';

const TEST_DB = 'property_management_test';

export async function startTestApp() {
  const uploadDir = await mkdtemp(path.join(os.tmpdir(), 'property-uploads-'));
  const config = loadConfig({
    JWT_SECRET: 'test-only-secret-that-is-long-enough-to-pass',
    MONGODB_URI: `mongodb://127.0.0.1:27017/${TEST_DB}`,
    UPLOAD_DIR: uploadDir,
  });
  await connectDatabase(config.mongoUri);
  await emptyDatabase();
  return {
    app: createApp(config),
    config,
    async close() {
      await emptyDatabase();
      await disconnectDatabase();
      await rm(uploadDir, { recursive: true, force: true });
    },
  };
}

async function emptyDatabase() {
  if (mongoose.connection.name !== TEST_DB) throw new Error('Refusing to empty a database that is not the test one.');
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}
