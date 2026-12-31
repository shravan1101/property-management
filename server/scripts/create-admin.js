// Makes an admin account. Run it on this PC: npm run create-admin
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { loadConfig } from '../config/env.js';
import { createPrompt } from '../lib/ask.js';
import { createUser } from '../lib/users.js';
import { User } from '../models/User.js';

const { ask, close } = createPrompt();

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
  close();
  await disconnectDatabase();
}
