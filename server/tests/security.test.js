import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { cookieValue, PASSWORD, signInBoth, startTestApp } from './helpers.js';

let server;
let admin;
let user;
const id = 'a'.repeat(24);
const property = '/api/properties/PROP-0001';

// Every route in plan.md except login. The last value is true for admin only.
const ROUTES = [
  ['post', '/api/auth/logout'],
  ['get', '/api/auth/me'],
  ['put', '/api/auth/password'],
  ['get', '/api/dashboard'],
  ['get', '/api/properties'],
  ['get', '/api/properties/filters'],
  ['get', property],
  ['post', '/api/properties', true],
  ['put', property, true],
  ['delete', property, true],
  ['get', `${property}/media/${id}`],
  ['post', `${property}/media`, true],
  ['put', `${property}/media/${id}`, true],
  ['delete', `${property}/media/${id}`, true],
  ['put', `${property}/cover`, true],
  ['get', '/api/owners'],
  ['get', `/api/owners/${id}`],
  ['post', '/api/owners', true],
  ['put', `/api/owners/${id}`, true],
  ['delete', `/api/owners/${id}`, true],
  ['get', '/api/users', true],
  ['post', '/api/users', true],
  ['put', `/api/users/${id}`, true],
  ['delete', `/api/users/${id}`, true],
];

before(async () => {
  server = await startTestApp();
  ({ admin, user } = await signInBoth(server.app));
  const ownerId = (await admin.post('/api/owners').send({ ownerName: 'O', phone: '1' })).body.id;
  await admin.post('/api/properties').send({ propertyName: 'P', propertyType: 'House', status: 'Sold', ownerId, location: { city: 'C' }, address: 'A' });
});
after(() => server.close());

test('every route refuses a visitor, and admin routes refuse a regular user', async () => {
  for (const [method, url, adminOnly] of ROUTES) {
    assert.equal((await request(server.app)[method](url)).status, 401, `visitor ${method} ${url}`);
    if (adminOnly) assert.equal((await user[method](url)).status, 403, `user ${method} ${url}`);
  }
  assert.equal((await user.get(property)).status, 200); // nothing above changed it
});

test('database operators and broken requests are turned away', async () => {
  const login = await request(server.app).post('/api/auth/login').send({ login: { $ne: null }, password: { $ne: null } });
  assert.equal(login.status, 400);
  assert.equal((await user.get('/api/properties?city[$ne]=x')).status, 200);
  assert.equal((await user.get('/api/properties?q=' + '('.repeat(5000))).status, 200);
  assert.equal((await user.get('/api/properties/%ff')).status, 400);
  assert.equal((await admin.post('/api/owners').send({ ownerName: 'x'.repeat(200_000) })).status, 413);
  const cut = await admin.post(`${property}/media`).set('Content-Type', 'multipart/form-data; boundary=x').send('--x\r\nContent-Disposition: form-data; name="files"; filename="a.png"\r\n\r\nabc');
  assert.equal(cut.status, 400);
});

test('an upload that is cut off leaves nothing behind', async () => {
  const listener = server.app.listen(0, '127.0.0.1');
  await new Promise((resolve) => listener.once('listening', resolve));
  const login = await request(server.app).post('/api/auth/login').send({ login: 'alex', password: PASSWORD });
  const tmp = path.join(server.config.uploadDir, 'tmp');

  const upload = http.request({
    host: '127.0.0.1',
    port: listener.address().port,
    method: 'POST',
    path: `${property}/media`,
    headers: {
      'Content-Type': 'multipart/form-data; boundary=x',
      'Content-Length': 10_000_000,
      Cookie: ['session', 'csrf'].map((n) => `${n}=${cookieValue(login, n)}`).join('; '),
      'X-CSRF-Token': cookieValue(login, 'csrf'),
    },
  });
  upload.on('error', () => {});
  upload.write('--x\r\nContent-Disposition: form-data; name="files"; filename="a.mp4"\r\n\r\n');
  upload.write(Buffer.alloc(1_000_000));
  await wait(300);
  assert.equal((await readdir(tmp)).length, 1);
  upload.destroy();
  await wait(500);
  assert.deepEqual(await readdir(tmp), []);
  listener.close();
});
