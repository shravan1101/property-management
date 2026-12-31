// Tests use their own database and a temporary upload folder, never real data.
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { prepareUploads } from '../lib/media.js';
import { loadConfig } from '../config/env.js';
import { createUser } from '../lib/users.js';

// One per process, so test files can run at the same time.
const TEST_DB = `property_management_test_${process.pid}`;

export async function startTestApp() {
  const uploadDir = await mkdtemp(path.join(os.tmpdir(), 'property-uploads-'));
  const config = loadConfig({
    JWT_SECRET: 'test-only-secret-that-is-long-enough-to-pass',
    MONGODB_URI: `mongodb://127.0.0.1:27017/${TEST_DB}`,
    UPLOAD_DIR: uploadDir,
  });
  await connectDatabase(config.mongoUri);
  await dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  await prepareUploads(config);
  return {
    app: createApp(config),
    config,
    async close() {
      await dropDatabase();
      await disconnectDatabase();
      await rm(uploadDir, { recursive: true, force: true });
    },
  };
}

async function dropDatabase() {
  if (mongoose.connection.name !== TEST_DB) throw new Error('Refusing to drop a database that is not the test one.');
  await mongoose.connection.dropDatabase();
}

// Signs in and returns an agent that keeps the cookies and sends the CSRF token.
export async function signIn(app, login, password) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ login, password });
  if (res.status !== 200) throw new Error(`Sign-in failed: ${res.status} ${res.body.message}`);
  const csrf = cookieValue(res, 'csrf');
  for (const method of ['post', 'put', 'delete']) {
    const send = agent[method].bind(agent);
    agent[method] = (url) => send(url).set('X-CSRF-Token', csrf);
  }
  return agent;
}

export const cookieValue = (res, name) =>
  res.headers['set-cookie']?.find((c) => c.startsWith(`${name}=`))?.split(';')[0].slice(name.length + 1);

export const PASSWORD = 'first-password-123';

export const addUser = (username, role = 'user') =>
  createUser({ username, email: `${username}@example.com`, password: PASSWORD, role });

// One admin and one regular user, both signed in.
export async function signInBoth(app) {
  await addUser('alex', 'admin');
  await addUser('jo');
  return { admin: await signIn(app, 'alex', PASSWORD), user: await signIn(app, 'jo', PASSWORD) };
}
