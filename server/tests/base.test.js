import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { loadConfig } from '../config/env.js';
import { startTestApp } from './helpers.js';

let server;
before(async () => (server = await startTestApp()));
after(() => server.close());

test('refuses weak or unsafe settings', () => {
  const secret = 'x'.repeat(40);
  assert.throws(() => loadConfig({}), /JWT_SECRET/);
  assert.throws(() => loadConfig({ JWT_SECRET: secret, MONGODB_URI: 'mongodb://db.example.com/x' }), /this PC/);
  assert.throws(() => loadConfig({ JWT_SECRET: secret, MONGODB_URI: 'nonsense' }), /this PC/);
  assert.equal(loadConfig({ JWT_SECRET: secret }).port, 5000);
});

test('errors are JSON and headers suit plain HTTP', async () => {
  const res = await request(server.app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
  assert.equal(res.status, 400);
  assert.equal(res.body.message, 'The request could not be read.');
  assert.equal(res.headers['strict-transport-security'], undefined);
  assert.doesNotMatch(res.headers['content-security-policy'], /upgrade-insecure-requests/);
  assert.equal(res.headers['cache-control'], 'no-store');
  assert.equal(res.headers['x-powered-by'], undefined);
});
