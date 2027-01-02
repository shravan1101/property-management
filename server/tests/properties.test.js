import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { signInBoth, startTestApp } from './helpers.js';

let server;
let admin;
let user;
let ann;
let raj;

const details = (over = {}) => ({
  propertyName: 'Plain House',
  propertyType: 'House',
  status: 'Available',
  ownerId: ann,
  location: { city: 'Marlow', area: 'Old Town' },
  address: '1 Elm Road',
  ...over,
});
const names = async (query) => (await user.get(`/api/properties${query}`)).body.items.map((p) => p.propertyName);

before(async () => {
  server = await startTestApp();
  ({ admin, user } = await signInBoth(server.app));
  ann = (await admin.post('/api/owners').send({ ownerName: 'Ann Field', phone: '1' })).body.id;
  raj = (await admin.post('/api/owners').send({ ownerName: 'Raj Patel', phone: '2' })).body.id;
  for (const over of [
    { propertyName: 'beta Villa' },
    { propertyName: 'Alpha Court', propertyType: 'Apartment', status: 'Sold', ownerId: raj, location: { city: 'Norwood', area: 'Millbrook' } },
    { propertyName: 'Cedar Plot', propertyType: 'Land', location: { city: 'Marlow' }, address: '9 Quay (East)' },
  ]) {
    assert.equal((await admin.post('/api/properties').send(details(over))).status, 201);
  }
});
after(() => server.close());

test('new properties get the next ID and hide nothing they should show', async () => {
  const { body } = await user.get('/api/properties/PROP-0001');
  assert.equal(body.propertyName, 'beta Villa');
  assert.equal(body.owner.ownerName, 'Ann Field');
  assert.deepEqual(body.specifications.extra, []);
  assert.equal(body.specifications.bedrooms, null);
  assert.deepEqual(body.media, []);
  assert.equal((await user.get('/api/properties/PROP-0099')).status, 404);
});

test('search, filters, sorting and paging work together', async () => {
  assert.deepEqual(await names(''), ['Cedar Plot', 'Alpha Court', 'beta Villa']);
  assert.deepEqual(await names('?sort=name'), ['Alpha Court', 'beta Villa', 'Cedar Plot']);
  assert.deepEqual(await names('?sort=name&order=desc'), ['Cedar Plot', 'beta Villa', 'Alpha Court']);
  assert.deepEqual(await names('?sort=location'), ['Cedar Plot', 'beta Villa', 'Alpha Court']);
  assert.deepEqual(await names('?q=raj'), ['Alpha Court']);
  assert.deepEqual(await names('?q=prop-0003'), ['Cedar Plot']);
  assert.deepEqual(await names('?q=(east'), ['Cedar Plot']);
  assert.deepEqual(await names('?city=Marlow&type=House&status=Available'), ['beta Villa']);
  assert.deepEqual(await names(`?owner=${raj}&city=Marlow`), []);
  assert.deepEqual(await names('?owner=nonsense'), []);
  assert.equal((await user.get('/api/properties?sort=__proto__&q=a&q=b&page=abc&limit=-5')).status, 200);
  const page = (await user.get('/api/properties?limit=2&page=2')).body;
  assert.deepEqual([page.items.length, page.total, page.page, page.pages], [1, 3, 2, 2]);
});

test('filter choices and the dashboard count what is there', async () => {
  const filters = (await user.get('/api/properties/filters')).body;
  assert.deepEqual(filters.cities, ['Marlow', 'Norwood']);
  assert.deepEqual(filters.areas, [{ city: 'Norwood', area: 'Millbrook' }, { city: 'Marlow', area: 'Old Town' }]);
  assert.deepEqual(filters.owners.map((o) => o.ownerName), ['Ann Field', 'Raj Patel']);

  const board = (await user.get('/api/dashboard')).body;
  assert.equal(board.totalProperties, 3);
  assert.equal(board.totalOwners, 2);
  assert.deepEqual(board.byStatus, { Available: 2, Occupied: 0, Sold: 1, 'Under Maintenance': 0 });
  assert.deepEqual(board.byLocation, [{ city: 'Marlow', count: 2 }, { city: 'Norwood', count: 1 }]);
  assert.equal(board.recent.length, 3);
});

test('bad details are refused field by field', async () => {
  const empty = await admin.post('/api/properties').send({});
  assert.equal(empty.status, 400);
  assert.deepEqual(empty.body.fields, {
    propertyName: 'Enter a name.',
    propertyType: 'Choose a type.',
    status: 'Choose a status.',
    ownerId: 'Choose an owner.',
    city: 'Enter the city.',
    address: 'Enter the complete address.',
  });
  const gone = await admin.post('/api/properties').send(details({ ownerId: 'a'.repeat(24) }));
  assert.equal(gone.body.fields.ownerId, 'Choose an owner.');
  const negative = await admin.post('/api/properties').send(details({ specifications: { bedrooms: -1 } }));
  assert.ok(negative.body.fields.bedrooms);
});

test('editing keeps the ID, and a deleted ID is not reused', async () => {
  const edited = await admin.put('/api/properties/PROP-0002').send(details({ propertyName: 'Alpha Two', ownerId: raj, propertyId: 'PROP-0500' }));
  assert.equal(edited.body.propertyId, 'PROP-0002');
  assert.equal(edited.body.propertyName, 'Alpha Two');
  assert.equal((await admin.delete('/api/properties/PROP-0003')).status, 204);
  assert.equal((await admin.post('/api/properties').send(details())).body.propertyId, 'PROP-0004');
});

test('a custom type is saved, tidied and can be filtered', async () => {
  const add = async (propertyType) => (await admin.post('/api/properties').send(details({ propertyName: 'Typed', propertyType }))).body;
  const first = await add('  Farm   house ');
  assert.equal(first.propertyType, 'Farm house');
  assert.equal((await add('FARM HOUSE')).propertyType, 'Farm house');
  assert.equal((await add('apartment')).propertyType, 'Apartment');
  assert.deepEqual((await user.get('/api/properties/filters')).body.types, ['Farm house']);
  assert.equal((await user.get('/api/properties?type=Farm%20house')).body.total, 2);

  const edited = await admin.put(`/api/properties/${first.propertyId}`).send(details({ propertyType: 'Villa' }));
  assert.equal(edited.body.propertyType, 'Villa');

  for (const [propertyType, message] of [['   ', 'Choose a type.'], ['x'.repeat(41), 'Use at most 40 characters.'], ['custom', 'Enter the type.'], [['House'], 'Choose a type.']]) {
    const refused = await admin.post('/api/properties').send(details({ propertyType }));
    assert.equal(refused.status, 400);
    assert.equal(refused.body.fields.propertyType, message);
  }
  assert.equal((await user.post('/api/properties').send(details({ propertyType: 'Barn' }))).status, 403);
});

test('a type saved before it left the list can still be edited', async () => {
  const saved = await admin.put('/api/properties/PROP-0001').send(details({ propertyName: 'beta Villa', propertyType: 'Other' }));
  assert.equal(saved.body.propertyType, 'Other');
});

test('a custom status is saved, tidied, filtered and counted', async () => {
  const add = async (status) => (await admin.post('/api/properties').send(details({ propertyName: 'Held', status }))).body;
  const first = await add('  On   hold ');
  assert.equal(first.status, 'On hold');
  assert.equal((await add('ON HOLD')).status, 'On hold');
  const sold = await add('sold');
  assert.equal(sold.status, 'Sold');
  assert.deepEqual((await user.get('/api/properties/filters')).body.statuses, ['On hold']);
  assert.equal((await user.get('/api/properties?status=On%20hold')).body.total, 2);

  const board = (await user.get('/api/dashboard')).body;
  assert.deepEqual(Object.keys(board.byStatus), ['Available', 'Occupied', 'Sold', 'Under Maintenance', 'On hold']);
  assert.equal(board.byStatus['On hold'], 2);
  assert.equal(Object.values(board.byStatus).reduce((a, b) => a + b), board.totalProperties);

  const edited = await admin.put(`/api/properties/${first.propertyId}`).send(details({ status: 'Reserved' }));
  assert.equal(edited.body.status, 'Reserved');

  for (const [status, message] of [['   ', 'Choose a status.'], ['x'.repeat(41), 'Use at most 40 characters.'], ['Custom', 'Enter the status.'], [{ $ne: null }, 'Choose a status.']]) {
    const refused = await admin.post('/api/properties').send(details({ status }));
    assert.equal(refused.status, 400);
    assert.equal(refused.body.fields.status, message);
  }
});

test('regular users can read but not change', async () => {
  assert.equal((await user.post('/api/properties').send(details())).status, 403);
  assert.equal((await user.put('/api/properties/PROP-0001').send(details())).status, 403);
  assert.equal((await user.delete('/api/properties/PROP-0001')).status, 403);
});
