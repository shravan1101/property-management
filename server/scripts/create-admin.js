// Makes an admin account. Run it on this PC: npm run create-admin
import readline from 'node:readline';
import { Writable } from 'node:stream';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { loadConfig } from '../config/env.js';
import { createUser } from '../lib/users.js';
import { User } from '../models/User.js';

// Typed passwords are not shown.
let hidden = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!hidden) process.stdout.write(chunk, encoding);
    done();
  },
});
const rl = readline.createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
rl.on('SIGINT', () => process.exit(1));
const lines = rl[Symbol.asyncIterator]();

async function ask(question, secret = false) {
  process.stdout.write(question);
  hidden = secret;
  const { value, done } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write('\n');
  if (done) throw new Error('Cancelled.');
  return value;
}

try {
  await connectDatabase(loadConfig().mongoUri);
  await User.init(); // the unique indexes must exist before the first account

  const username = await ask('Username: ');
  const email = await ask('Email: ');
  const password = await ask('Password (10 characters or more): ', true);
  if (password !== (await ask('Type the password again: ', true))) throw new Error('The passwords don’t match.');

  const user = await createUser({ username, email, password, role: 'admin' });
  console.log(`Admin "${user.username}" created.`);
} catch (error) {
  console.error(error.fields ? Object.values(error.fields).join('\n') : error.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await disconnectDatabase();
}
