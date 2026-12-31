// Adds one property with photos and videos through the running backend, then
// shows what was saved and where: npm run try-backend
import { openAsBlob } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { STATUSES, TYPES } from '../config/constants.js';
import { createPrompt } from '../lib/ask.js';

const API = process.env.API_URL || 'http://127.0.0.1:5000/api';
const UPLOADS = process.env.UPLOAD_DIR || fileURLToPath(new URL('../uploads', import.meta.url));
const { ask, close } = createPrompt();
const askOr = async (question, fallback) => (await ask(`${question} [${fallback}]: `)).trim() || fallback;
// Accepts any capitals, and asks again if the answer isn't in the list.
async function choose(name, choices) {
  for (;;) {
    const answer = await askOr(`${name}: ${choices.join(', ')}`, choices[0]);
    const found = choices.find((c) => c.toLowerCase() === answer.toLowerCase());
    if (found) return found;
    console.log(`  Please type one of these: ${choices.join(', ')}`);
  }
}
async function askNumber(question, fallback) {
  for (;;) {
    const answer = Number(await askOr(question, fallback));
    if (answer >= 0) return answer;
    console.log('  Please type a number.');
  }
}
const show = (ok, text) => console.log(`  ${ok ? 'OK  ' : 'FAIL'}  ${text}`);

let cookies = {};
async function call(method, url, body) {
  const headers = { Cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; '), 'X-CSRF-Token': cookies.csrf ?? '' };
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(API + url, { method, headers, body: isForm || !body ? body : JSON.stringify(body) });
  } catch {
    throw new Error('The backend did not answer. Start it in another window: npm run dev -w server');
  }
  for (const line of res.headers.getSetCookie()) {
    const [, name, value] = line.match(/^([^=]+)=([^;]*)/);
    cookies[name] = value;
  }
  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) throw Object.assign(new Error([data.message, ...Object.values(data.fields ?? {})].join('\n  ')), { status: res.status });
  return data;
}

// Asks again after a wrong password. The backend stops this after five tries.
async function logIn() {
  for (;;) {
    try {
      const login = await ask('Username: ');
      return await call('POST', '/auth/login', { login, password: await ask('Password (nothing shows while you type): ', true) });
    } catch (error) {
      if (error.status !== 401) throw error;
      console.log(`  ${error.message} Try again.`);
    }
  }
}

async function askForFiles() {
  const files = [];
  console.log('\nPhotos (JPG, PNG, WebP) and videos (MP4, WebM). Drag a file into this window and press Enter.');
  for (;;) {
    const file = (await ask(`File ${files.length + 1} (or just Enter to finish): `)).trim().replace(/^& /, '').replace(/^(["'])(.*)\1$/, '$2');
    if (!file) return files;
    const found = await stat(file).catch(() => null);
    if (found?.isFile()) files.push(file);
    else console.log('  That file was not found. Try again.');
  }
}

try {
  console.log('Log in with the admin account you created.');
  const { user } = await logIn();
  console.log(`Logged in as ${user.username} (${user.role}).\n\nProperty details. Press Enter to use the example in [ ].`);

  const property = {
    propertyName: await askOr('Name', 'Test House'),
    propertyType: await choose('Type', TYPES),
    status: await choose('Status', STATUSES),
    location: { city: await askOr('City', 'Test City'), area: await askOr('Area', 'Test Area') },
    address: await askOr('Complete address', '1 Test Road, Test City'),
    description: await askOr('Description', 'Added to try the backend.'),
    specifications: { bedrooms: await askNumber('Bedrooms', '2') },
  };
  const owner = { ownerName: await askOr('Owner name', 'Test Owner'), phone: await askOr('Owner phone', '0000000000') };
  const files = await askForFiles();

  const { id: ownerId } = await call('POST', '/owners', owner);
  let propertyId;
  try {
    ({ propertyId } = await call('POST', '/properties', { ...property, ownerId }));
  } catch (error) {
    await call('DELETE', `/owners/${ownerId}`);
    throw error;
  }

  console.log('\nResults');
  show(true, `Property saved as ${propertyId}`);
  for (const file of files) {
    const form = new FormData();
    form.append('files', await openAsBlob(file), path.basename(file));
    try {
      await call('POST', `/properties/${propertyId}/media`, form);
      show(true, `Uploaded ${path.basename(file)}`);
    } catch (error) {
      show(false, error.message);
    }
  }

  const saved = await call('GET', `/properties/${propertyId}`);
  show(saved.propertyName === property.propertyName, `Read back from MongoDB: ${saved.propertyName}, ${saved.location.city}, owner ${saved.owner.ownerName}, ${saved.media.length} file(s)`);
  for (const media of saved.media) {
    const url = `${API}/properties/${propertyId}/media/${media.id}`;
    const visitor = await fetch(url);
    await visitor.arrayBuffer();
    show(visitor.status === 401, `${media.originalName}: refused without a login`);
    if (media.kind !== 'video') continue;
    const part = await fetch(url, { headers: { Cookie: `session=${cookies.session}`, Range: 'bytes=0-99' } });
    await part.arrayBuffer();
    show(part.status === 206, `${media.originalName}: can be played from any point`);
  }

  const folder = path.join(UPLOADS, 'properties', propertyId);
  console.log(`\nDetails: MongoDB on this PC, database "property_management", collection "properties"\nFiles:   ${saved.media.length ? folder : 'none uploaded'}`);
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true }).catch(() => [])) {
    if (entry.isFile()) console.log(`         ${path.relative(folder, path.join(entry.parentPath, entry.name))}`);
  }

  console.log('\nLook at the files now if you like.');
  const answer = await ask(`Delete ${propertyId}, its files and its owner? (y/N): `);
  if (answer.trim().toLowerCase() === 'y') {
    await call('DELETE', `/properties/${propertyId}`);
    await call('DELETE', `/owners/${ownerId}`);
    console.log('Deleted.');
  } else {
    console.log('Kept.');
  }
} catch (error) {
  console.error(`\n  ${error.message}`);
  process.exitCode = 1;
} finally {
  close();
}
