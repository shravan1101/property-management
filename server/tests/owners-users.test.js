import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Owner } from '../models/Owner.js';
import { Property } from '../models/Property.js';
import { addUser, PASSWORD, signIn, signInBoth, startTestApp } from './helpers.js';

let server;
let admin;
let user;
before(async () => {
  server = await startTestApp();
  ({ admin, user } = await signInBoth(server.app));
});
after(() => server.close());

test('owners can be added, searched, edited and paged', async () => {
  const added = await admin.post('/api/owners').send({ ownerName: ' Zed (Holdings) ', phone: '01632 960001' });
  assert.equal(added.status, 201);
  assert.equal(added.body.ownerName, 'Zed (Holdings)');
  assert.equal(added.body.propertyCount, 0);
  await admin.post('/api/owners').send({ ownerName: 'amy', phone: '2', email: 'amy@example.com' });
  await admin.post('/api/owners').send({ ownerName: 'Bob', phone: '3' });

  const all = (await user.get('/api/owners?limit=2')).body;
  assert.deepEqual(all.items.map((o) => o.ownerName), ['amy', 'Bob']);
  assert.deepEqual([all.total, all.page, all.pages], [3, 1, 2]);
  assert.equal((await user.get('/api/owners?page=99&limit=2')).body.page, 2);
  // Symbols in a search are just text.
  assert.equal((await user.get('/api/owners?q=(holdings')).body.total, 1);
  assert.equal((await user.get('/api/owners?q=.*')).body.total, 0);
  assert.equal((await user.get('/api/owners?q=a&q=b')).status, 200);

  const edited = await admin.put(`/api/owners/${added.body.id}`).send({ ownerName: 'Zed', phone: '4', notes: 'Call first' });
  assert.equal(edited.body.notes, 'Call first');
  assert.equal((await user.get(`/api/owners/${added.body.id}`)).body.phone, '4');
});

test('owner details are checked, and only admins change them', async () => {
  const bad = await admin.post('/api/owners').send({ email: 'nope' });
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.body.fields, { ownerName: 'Enter a name.', phone: 'Enter a phone number.', email: 'Enter a valid email, or leave it empty.' });

  const { id } = await Owner.findOne();
  assert.equal((await user.post('/api/owners').send({ ownerName: 'x', phone: '1' })).status, 403);
  assert.equal((await user.put(`/api/owners/${id}`).send({ ownerName: 'x', phone: '1' })).status, 403);
  assert.equal((await user.delete(`/api/owners/${id}`)).status, 403);
  for (const missing of ['nonsense', 'a'.repeat(24)]) {
    assert.equal((await user.get(`/api/owners/${missing}`)).status, 404);
  }
});

test('an owner with a property cannot be deleted', async () => {
  const owner = await Owner.create({ ownerName: 'Keeps', phone: '1' });
  await Property.create({ propertyId: 'PROP-9999', propertyName: 'P', owner, propertyType: 'House', status: 'Sold', location: { city: 'C' }, address: 'A' });
  const refused = await admin.delete(`/api/owners/${owner.id}`);
  assert.equal(refused.status, 409);
  await Property.deleteMany();
  assert.equal((await admin.delete(`/api/owners/${owner.id}`)).status, 204);
  assert.equal((await admin.get(`/api/owners/${owner.id}`)).status, 404);
});

test('regular users cannot see or change accounts', async () => {
  for (const [method, url] of [['get', '/api/users'], ['post', '/api/users'], ['put', `/api/users/${'a'.repeat(24)}`], ['delete', `/api/users/${'a'.repeat(24)}`]]) {
    assert.equal((await user[method](url)).status, 403, `${method} ${url}`);
  }
});

test('admins manage accounts without ever seeing passwords', async () => {
  const added = await admin.post('/api/users').send({ username: 'kim', email: 'kim@example.com', role: 'user', password: PASSWORD });
  assert.equal(added.status, 201);
  const taken = await admin.post('/api/users').send({ username: 'KIM', email: 'kim@example.com', role: 'user', password: PASSWORD });
  assert.deepEqual(Object.keys(taken.body.fields).sort(), ['email', 'username']);

  const list = (await admin.get('/api/users')).body.items;
  assert.ok(list.every((u) => u.password === undefined && u.tokenVersion === undefined));

  const kim = await signIn(server.app, 'kim', PASSWORD);
  const renamed = await admin.put(`/api/users/${added.body.id}`).send({ username: 'kimberly', password: '' });
  assert.equal(renamed.body.username, 'kimberly');
  assert.equal((await kim.get('/api/auth/me')).status, 200);

  await admin.put(`/api/users/${added.body.id}`).send({ isActive: false });
  assert.equal((await kim.get('/api/auth/me')).status, 401);
  await admin.put(`/api/users/${added.body.id}`).send({ isActive: true, password: 'reset-password-789' });
  assert.equal((await kim.get('/api/auth/me')).status, 401); // stays signed out
  await signIn(server.app, 'kimberly', 'reset-password-789');

  assert.equal((await admin.delete(`/api/users/${added.body.id}`)).status, 204);
});

test('the last active admin cannot be removed, even by two requests at once', async () => {
  const { items } = (await admin.get('/api/users')).body;
  const alex = items.find((u) => u.username === 'alex');
  for (const change of [{ role: 'user' }, { isActive: false }]) {
    assert.equal((await admin.put(`/api/users/${alex.id}`).send(change)).status, 409);
  }
  assert.equal((await admin.delete(`/api/users/${alex.id}`)).status, 409);

  // Changing your own password keeps you signed in.
  assert.equal((await admin.put(`/api/users/${alex.id}`).send({ password: 'another-password-1' })).status, 200);
  assert.equal((await admin.get('/api/auth/me')).status, 200);

  const second = await addUser('sam', 'admin');
  const sam = await signIn(server.app, 'sam', PASSWORD);
  const results = await Promise.all([admin.delete(`/api/users/${second.id}`), sam.delete(`/api/users/${alex.id}`)]);
  assert.equal(results.filter((r) => r.status === 204).length, 1);
});
