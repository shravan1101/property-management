// Creates server/.env from .env.example with a new random secret.
// An existing file is never changed.
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const example = await readFile(new URL('../.env.example', import.meta.url), 'utf8');
const filled = example.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`);

try {
  await writeFile(new URL('../.env', import.meta.url), filled, { flag: 'wx' });
  console.log('Created server/.env with a new secret.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('server/.env already exists, so it was left as it is.');
}
