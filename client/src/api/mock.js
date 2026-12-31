// An in-memory stand-in for the server. It follows the API list in plan.md.
// Changes last until the page is refreshed; only the sign-in survives a refresh.
import { ApiError } from './errors.js';
import { createSeed, STATUSES, TYPES } from './seed.js';

const SESSION_KEY = 'mock-session';
const storage = globalThis.sessionStorage;
let db = createSeed();
let session = storage?.getItem(SESSION_KEY) ?? null;
let failedLogins = 0;

export function resetMock() {
  db = createSeed();
  setSession(null);
  failedLogins = 0;
}

function setSession(id) {
  session = id;
  if (id) storage?.setItem(SESSION_KEY, id);
  else storage?.removeItem(SESSION_KEY);
}

const fail = (status, message, fields) => {
  throw new ApiError(status, message, fields);
};
const now = () => new Date().toISOString();
const text = (value) => String(value ?? '').trim();
const newId = (prefix) => `${prefix}-${(db.nextId += 1)}`;
const publicUser = (user) => Object.fromEntries(Object.entries(user).filter(([key]) => key !== 'password'));

function currentUser() {
  const user = db.users.find((u) => u.id === session && u.isActive);
  if (!user) fail(401, 'Please log in.');
  return user;
}
function admin() {
  if (currentUser().role !== 'admin') fail(403, 'Only admins can do that.');
}
// To see a failed upload: sessionStorage.setItem('mock-upload-fail', '1').
function checkUpload(file) {
  if (file.kind === 'video' && storage?.getItem('mock-upload-fail')) fail(500, 'The upload was interrupted.');
}
const find = (list, key, value, what) => list.find((item) => item[key] === value) ?? fail(404, `${what} not found.`);
const findProperty = (id) => find(db.properties, 'propertyId', id, 'Property');
const findOwner = (id) => find(db.owners, 'id', id, 'Owner');
const findUser = (id) => find(db.users, 'id', id, 'User');

function withOwner({ ownerId, ...property }) {
  const owner = db.owners.find((o) => o.id === ownerId);
  return { ...property, owner: owner && { id: owner.id, ownerName: owner.ownerName, phone: owner.phone, email: owner.email } };
}
const withCount = (owner) => ({ ...owner, propertyCount: db.properties.filter((p) => p.ownerId === owner.id).length });

function paginate(items, query, size) {
  const limit = Math.min(Math.max(Number(query.limit) || size, 1), 100);
  const pages = Math.max(Math.ceil(items.length / limit), 1);
  const page = Math.min(Math.max(Number(query.page) || 1, 1), pages);
  return { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, pages };
}

function listProperties(query) {
  const q = text(query.q).toLowerCase();
  const matches = db.properties.map(withOwner).filter((p) =>
    (!q || [p.propertyName, p.propertyId, p.address, p.owner?.ownerName].some((v) => v?.toLowerCase().includes(q))) &&
    (!query.city || p.location.city === query.city) &&
    (!query.area || p.location.area === query.area) &&
    (!query.owner || p.owner?.id === query.owner) &&
    (!query.type || p.propertyType === query.type) &&
    (!query.status || p.status === query.status));
  const keys = {
    createdAt: (p) => p.createdAt,
    name: (p) => p.propertyName.toLowerCase(),
    location: (p) => `${p.location.city} ${p.location.area}`.toLowerCase(),
  };
  const sort = keys[query.sort] ? query.sort : 'createdAt';
  const order = query.order ?? (sort === 'createdAt' ? 'desc' : 'asc');
  matches.sort((a, b) => keys[sort](a).localeCompare(keys[sort](b)) * (order === 'desc' ? -1 : 1));
  return paginate(matches, query, 24);
}

function filterOptions() {
  const places = new Map();
  for (const { location } of db.properties) {
    if (!places.has(location.city)) places.set(location.city, new Set());
    places.get(location.city).add(location.area);
  }
  return {
    cities: [...places.keys()].sort(),
    areas: [...places].flatMap(([city, areas]) => [...areas].map((area) => ({ city, area }))).sort((a, b) => a.area.localeCompare(b.area)),
    owners: db.owners.map(({ id, ownerName }) => ({ id, ownerName })).sort((a, b) => a.ownerName.localeCompare(b.ownerName)),
  };
}

function dashboard() {
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, db.properties.filter((p) => p.status === s).length]));
  const cities = {};
  for (const p of db.properties) cities[p.location.city] = (cities[p.location.city] ?? 0) + 1;
  return {
    totalProperties: db.properties.length,
    totalOwners: db.owners.length,
    byStatus,
    byLocation: Object.entries(cities).map(([city, count]) => ({ city, count })).sort((a, b) => b.count - a.count),
    recent: listProperties({ limit: 6 }).items,
  };
}

function propertyFields(body) {
  const fields = {};
  if (!text(body.propertyName)) fields.propertyName = 'Enter a name.';
  if (!TYPES.includes(body.propertyType)) fields.propertyType = 'Choose a type.';
  if (!STATUSES.includes(body.status)) fields.status = 'Choose a status.';
  if (!text(body.location?.city)) fields.city = 'Enter the city.';
  if (!text(body.address)) fields.address = 'Enter the complete address.';
  if (!db.owners.some((o) => o.id === body.ownerId)) fields.ownerId = 'Choose an owner.';
  if (Object.keys(fields).length) fail(400, 'Check the marked fields.', fields);
  return {
    propertyName: text(body.propertyName),
    ownerId: body.ownerId,
    propertyType: body.propertyType,
    status: body.status,
    location: { city: text(body.location.city), area: text(body.location.area) },
    address: text(body.address),
    description: text(body.description),
    specifications: { extra: [], ...body.specifications },
  };
}

function ownerFields(body) {
  const fields = {};
  if (!text(body.ownerName)) fields.ownerName = 'Enter a name.';
  if (!text(body.phone)) fields.phone = 'Enter a phone number.';
  if (text(body.email) && !/^\S+@\S+\.\S+$/.test(text(body.email))) fields.email = 'Enter a valid email, or leave it empty.';
  if (Object.keys(fields).length) fail(400, 'Check the marked fields.', fields);
  return Object.fromEntries(['ownerName', 'phone', 'email', 'address', 'notes'].map((k) => [k, text(body[k])]));
}

function userFields(body, existing) {
  const fields = {};
  const username = text(body.username ?? existing?.username);
  const email = text(body.email ?? existing?.email);
  const role = body.role ?? existing?.role;
  const taken = (key, value) => db.users.some((u) => u !== existing && u[key].toLowerCase() === value.toLowerCase());
  if (!username) fields.username = 'Enter a username.';
  else if (taken('username', username)) fields.username = 'That username is already used.';
  if (!/^\S+@\S+\.\S+$/.test(email)) fields.email = 'Enter a valid email.';
  else if (taken('email', email)) fields.email = 'That email is already used.';
  if (!['admin', 'user'].includes(role)) fields.role = 'Choose a role.';
  if ((!existing || body.password) && text(body.password).length < 10) fields.password = 'Use at least 10 characters.';
  if (Object.keys(fields).length) fail(400, 'Check the marked fields.', fields);
  return { username, email, role, isActive: body.isActive ?? existing?.isActive ?? true, ...(body.password ? { password: body.password } : {}) };
}

function keepOneAdmin(target, next) {
  const stays = next && next.role === 'admin' && next.isActive;
  const others = db.users.some((u) => u !== target && u.role === 'admin' && u.isActive);
  if (!stays && !others) fail(409, 'This is the last active admin, so it can’t be removed or changed.');
}

const routes = [
  ['POST', '/auth/login', ({ body }) => {
    if (failedLogins >= 5) fail(429, 'Too many attempts.');
    const login = text(body.login).toLowerCase();
    const user = db.users.find((u) => u.isActive && [u.username, u.email].includes(login) && u.password === body.password);
    if (!user) {
      failedLogins += 1;
      fail(401, 'Username or password is incorrect.');
    }
    failedLogins = 0;
    setSession(user.id);
    return { user: publicUser(user) };
  }],
  ['POST', '/auth/logout', () => setSession(null)],
  ['GET', '/auth/me', () => ({ user: publicUser(currentUser()) })],
  ['PUT', '/auth/password', ({ body }) => {
    const user = currentUser();
    if (body.currentPassword !== user.password) fail(400, 'Check the marked fields.', { currentPassword: 'That isn’t your current password.' });
    if (text(body.newPassword).length < 10) fail(400, 'Check the marked fields.', { newPassword: 'Use at least 10 characters.' });
    user.password = body.newPassword;
  }],

  ['GET', '/dashboard', () => (currentUser(), dashboard())],

  ['GET', '/properties', ({ query }) => (currentUser(), listProperties(query))],
  ['GET', '/properties/filters', () => (currentUser(), filterOptions())],
  ['GET', '/properties/:id', ({ params }) => (currentUser(), withOwner(findProperty(params.id)))],
  ['POST', '/properties', ({ body }) => {
    admin();
    const data = propertyFields(body);
    const property = {
      propertyId: `PROP-${String(db.nextPropertyNumber).padStart(4, '0')}`,
      ...data, media: [], coverMediaId: null, createdAt: now(), updatedAt: now(),
    };
    db.nextPropertyNumber += 1;
    db.properties.unshift(property);
    return withOwner(property);
  }],
  ['PUT', '/properties/:id', ({ params, body }) => {
    admin();
    const property = findProperty(params.id);
    Object.assign(property, propertyFields(body), { updatedAt: now() });
    return withOwner(property);
  }],
  ['DELETE', '/properties/:id', ({ params }) => {
    admin();
    db.properties.splice(db.properties.indexOf(findProperty(params.id)), 1);
  }],

  // Uploads are previews only: the caller passes a local object URL for each file.
  ['POST', '/properties/:id/media', ({ params, body }) => {
    admin();
    const property = findProperty(params.id);
    body.files.forEach(checkUpload);
    const added = body.files.map((file) => ({ ...file, id: newId('med'), uploadedAt: now() }));
    property.media.push(...added);
    property.coverMediaId ??= added.find((m) => m.kind === 'image')?.id ?? null;
    return withOwner(property);
  }],
  ['PUT', '/properties/:id/media/:mediaId', ({ params, body }) => {
    admin();
    const property = findProperty(params.id);
    checkUpload(body.file);
    Object.assign(find(property.media, 'id', params.mediaId, 'File'), body.file, { id: params.mediaId, uploadedAt: now() });
    return withOwner(property);
  }],
  ['DELETE', '/properties/:id/media/:mediaId', ({ params }) => {
    admin();
    const property = findProperty(params.id);
    property.media.splice(property.media.indexOf(find(property.media, 'id', params.mediaId, 'File')), 1);
    if (property.coverMediaId === params.mediaId) property.coverMediaId = property.media.find((m) => m.kind === 'image')?.id ?? null;
    return withOwner(property);
  }],
  ['PUT', '/properties/:id/cover', ({ params, body }) => {
    admin();
    const property = findProperty(params.id);
    if (find(property.media, 'id', body.mediaId, 'File').kind !== 'image') fail(400, 'The main image must be a photo.');
    property.coverMediaId = body.mediaId;
    return withOwner(property);
  }],

  ['GET', '/owners', ({ query }) => {
    currentUser();
    const q = text(query.q).toLowerCase();
    const matches = db.owners
      .filter((o) => !q || [o.ownerName, o.phone, o.email].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => a.ownerName.localeCompare(b.ownerName));
    const result = paginate(matches, query, 7);
    return { ...result, items: result.items.map(withCount) };
  }],
  ['GET', '/owners/:id', ({ params }) => (currentUser(), withCount(findOwner(params.id)))],
  ['POST', '/owners', ({ body }) => {
    admin();
    const owner = { id: newId('own'), ...ownerFields(body), createdAt: now(), updatedAt: now() };
    db.owners.push(owner);
    return withCount(owner);
  }],
  ['PUT', '/owners/:id', ({ params, body }) => {
    admin();
    const owner = findOwner(params.id);
    Object.assign(owner, ownerFields(body), { updatedAt: now() });
    return withCount(owner);
  }],
  ['DELETE', '/owners/:id', ({ params }) => {
    admin();
    const owner = findOwner(params.id);
    if (withCount(owner).propertyCount) fail(409, 'This owner still has properties, so they can’t be deleted.');
    db.owners.splice(db.owners.indexOf(owner), 1);
  }],

  ['GET', '/users', () => (admin(), { items: db.users.map(publicUser) })],
  ['POST', '/users', ({ body }) => {
    admin();
    const user = { id: newId('usr'), ...userFields(body), createdAt: now() };
    db.users.push(user);
    return publicUser(user);
  }],
  ['PUT', '/users/:id', ({ params, body }) => {
    admin();
    const user = findUser(params.id);
    const next = userFields(body, user);
    keepOneAdmin(user, next);
    Object.assign(user, next);
    return publicUser(user);
  }],
  ['DELETE', '/users/:id', ({ params }) => {
    admin();
    const user = findUser(params.id);
    keepOneAdmin(user);
    db.users.splice(db.users.indexOf(user), 1);
  }],
];

function match(pattern, path) {
  const want = pattern.split('/');
  const got = path.split('/');
  if (want.length !== got.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i += 1) {
    if (want[i].startsWith(':')) params[want[i].slice(1)] = decodeURIComponent(got[i]);
    else if (want[i] !== got[i]) return null;
  }
  return params;
}

export async function mockRequest(method, path, { query = {}, body = {} } = {}, delay = 250) {
  await new Promise((resolve) => setTimeout(resolve, delay));
  // To see the error states: sessionStorage.setItem('mock-offline', '1') in the browser console.
  if (storage?.getItem('mock-offline')) throw new TypeError('Failed to fetch');
  for (const [m, pattern, handler] of routes) {
    const params = m === method && match(pattern, path);
    // Copy the result so a page can't change the "database" by accident.
    if (params) return structuredClone(handler({ params, query, body }) ?? null);
  }
  return fail(404, 'Not found.');
}
