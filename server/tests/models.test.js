import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import bcrypt from 'bcrypt';
import { createUser } from '../lib/users.js';
import { nextPropertyId } from '../models/Counter.js';
import { IGNORE_CASE, User } from '../models/User.js';
import { startTestApp } from './helpers.js';

let server;
before(async () => (server = await startTestApp()));
after(() => server.close());

const person = { username: 'Sam', email: 'sam@example.com', password: 'long-enough-password', role: 'user' };

test('passwords are stored as bcrypt hashes and never returned', async () => {
  const user = await createUser(person);
  assert.equal(user.toPublic().password, undefined);
  assert.equal((await User.findById(user.id)).password, undefined);
  const stored = (await User.findById(user.id).select('+password')).password;
  assert.notEqual(stored, person.password);
  assert.ok(await bcrypt.compare(person.password, stored));
});

test('usernames and emails are unique whatever their capitals', async () => {
  await assert.rejects(createUser({ ...person, username: 'SAM', email: 'SAM@example.com' }), (error) => {
    assert.deepEqual(Object.keys(error.fields).sort(), ['email', 'username']);
    return true;
  });
  // The index catches it too, if two requests arrive together.
  await assert.rejects(User.create({ ...person, username: 'sAm', email: 'other@example.com' }), { code: 11000 });
  assert.equal(await User.countDocuments({ username: 'sam' }).collation(IGNORE_CASE), 1);
});

test('bad details are refused with a message per field', async () => {
  await assert.rejects(createUser({ username: ' ', email: 'no', password: 'short', role: 'owner' }), (error) => {
    assert.deepEqual(Object.keys(error.fields).sort(), ['email', 'password', 'role', 'username']);
    return true;
  });
  await assert.rejects(createUser({ ...person, username: 'x', email: 'x@example.com', password: 'é'.repeat(40) }), /marked fields/);
});

test('property IDs count up and do not repeat', async () => {
  const ids = await Promise.all(Array.from({ length: 5 }, nextPropertyId));
  assert.deepEqual(ids.sort(), ['PROP-0001', 'PROP-0002', 'PROP-0003', 'PROP-0004', 'PROP-0005']);
});

test('create-admin makes an admin from the answers typed', async () => {
  const script = fileURLToPath(new URL('../scripts/create-admin.js', import.meta.url));
  const child = spawn(process.execPath, [script], {
    env: { ...process.env, JWT_SECRET: server.config.jwtSecret, MONGODB_URI: server.config.mongoUri },
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  child.stdin.end('boss\nboss@example.com\nsecret-passphrase\nsecret-passphrase\n');
  const code = await new Promise((resolve) => child.on('close', resolve));

  assert.equal(code, 0, output);
  assert.doesNotMatch(output, /secret-passphrase/);
  assert.equal((await User.findOne({ username: 'boss' })).role, 'admin');
});
