import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createUser } from '../lib/users.js';
import { requireAdmin, requireUser } from '../middleware/auth.js';
import { errorHandler } from '../middleware/errors.js';
import { User } from '../models/User.js';
import { cookieValue, signIn, startTestApp } from './helpers.js';

let server;
let app;
const PASSWORD = 'first-password-123';
const add = (username, role = 'user') => createUser({ username, email: `${username}@example.com`, password: PASSWORD, role });
const login = (name, password = PASSWORD) => request(app).post('/api/auth/login').send({ login: name, password });

before(async () => {
  server = await startTestApp();
  app = server.app;
  await add('alex', 'admin');
  await add('jo');
});
after(() => server.close());

test('signs in by username or email and sets safe cookies', async () => {
  for (const name of ['ALEX', 'Alex@Example.com']) {
    const res = await login(name);
    assert.equal(res.status, 200);
    assert.equal(res.body.user.username, 'alex');
    assert.equal(res.body.user.password, undefined);
    const [session, csrf] = ['session', 'csrf'].map((n) => res.headers['set-cookie'].find((c) => c.startsWith(`${n}=`)));
    assert.match(session, /HttpOnly/);
    assert.match(session, /SameSite=Strict/);
    assert.doesNotMatch(csrf, /HttpOnly/);
  }
});

test('gives the same answer for a wrong password and an unknown user', async () => {
  const [wrong, unknown] = [await login('jo', 'nope'), await login('nobody', 'nope')];
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
});

test('refuses a login sent as a web form', async () => {
  const res = await request(app).post('/api/auth/login').type('form').send({ login: 'alex', password: PASSWORD });
  assert.equal(res.status, 400);
});

test('everything else needs a signed-in user', async () => {
  for (const [method, url] of [['get', '/api/auth/me'], ['post', '/api/auth/logout'], ['put', '/api/auth/password'], ['get', '/api/anything']]) {
    assert.equal((await request(app)[method](url)).status, 401, `${method} ${url}`);
  }
  const alex = await signIn(app, 'alex', PASSWORD);
  assert.equal((await alex.get('/api/anything')).status, 404);
});

test('refuses forged, expired and unsigned session cookies', async () => {
  const { id } = await User.findOne({ username: 'alex' });
  const claims = { sub: id, ver: 0, csrf: 'x' };
  const forged = jwt.sign(claims, 'another-secret-another-secret-another');
  const expired = jwt.sign({ ...claims, exp: 1 }, server.config.jwtSecret);
  const unsigned = jwt.sign(claims, null, { algorithm: 'none' });
  for (const token of [forged, expired, unsigned]) {
    assert.equal((await request(app).get('/api/auth/me').set('Cookie', `session=${token}`)).status, 401);
  }
});

test('changes need the CSRF token', async () => {
  const res = await login('jo');
  const cookies = ['session', 'csrf'].map((n) => `${n}=${cookieValue(res, n)}`).join('; ');
  assert.equal((await request(app).post('/api/auth/logout').set('Cookie', cookies)).status, 403);
  assert.equal((await request(app).post('/api/auth/logout').set('Cookie', cookies).set('X-CSRF-Token', 'wrong')).status, 403);
  const out = await request(app).post('/api/auth/logout').set('Cookie', cookies).set('X-CSRF-Token', cookieValue(res, 'csrf'));
  assert.equal(out.status, 204);
  assert.match(out.headers['set-cookie'].join(), /session=;/);
});

test('changing the password signs out other devices only', async () => {
  await add('kim');
  const [here, there] = [await signIn(app, 'kim', PASSWORD), await signIn(app, 'kim', PASSWORD)];

  const wrong = await here.put('/api/auth/password').send({ currentPassword: 'nope', newPassword: 'second-password-456' });
  assert.equal(wrong.body.fields.currentPassword, 'That isn’t your current password.');
  const short = await here.put('/api/auth/password').send({ currentPassword: PASSWORD, newPassword: 'short' });
  assert.equal(short.body.fields.newPassword, 'Use at least 10 characters.');

  const done = await here.put('/api/auth/password').send({ currentPassword: PASSWORD, newPassword: 'second-password-456' });
  assert.equal(done.status, 204);
  assert.equal((await here.get('/api/auth/me')).status, 200);
  assert.equal((await there.get('/api/auth/me')).status, 401);
  assert.equal((await login('kim')).status, 401);
  assert.equal((await login('kim', 'second-password-456')).status, 200);
});

test('a deactivated user is out at once and cannot sign in', async () => {
  await add('lee');
  const lee = await signIn(app, 'lee', PASSWORD);
  await User.updateOne({ username: 'lee' }, { isActive: false });
  assert.equal((await lee.get('/api/auth/me')).status, 401);
  assert.equal((await login('lee')).status, 401);
});

test('only admins pass the admin check', async () => {
  const probe = express();
  probe.use(cookieParser(), requireUser(server.config));
  probe.get('/admin', requireAdmin, (req, res) => res.json({ ok: true }));
  probe.use(errorHandler);
  for (const [name, status] of [['alex', 200], ['jo', 403]]) {
    const cookie = `session=${cookieValue(await login(name), 'session')}`;
    assert.equal((await request(probe).get('/admin').set('Cookie', cookie)).status, status, name);
  }
});

test('five wrong passwords make that username wait, not others', async () => {
  await add('max');
  for (let i = 0; i < 4; i += 1) assert.equal((await login('max', 'nope')).status, 401);
  assert.equal((await login('max')).status, 200); // right passwords don't count
  assert.equal((await login('max', 'nope')).status, 401);
  const blocked = await login('MAX');
  assert.equal(blocked.status, 429);
  assert.match(blocked.body.message, /15 minutes/);
  assert.equal((await login('alex')).status, 200);
});
