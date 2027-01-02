// Opens the app with made-up records, apart from the real ones: npm run demo
// To put the records back as they were: npm run demo -- --reset
import { execSync } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { loadConfig } from '../config/env.js';
import { users } from '../demo/data.js';
import { demoEnv, fillDemo, isFilled } from '../lib/demo.js';
import { isBuilt } from '../lib/website.js';

// PowerShell can drop the "--", and then npm passes the word on this way instead.
const reset = process.argv.includes('--reset') || process.env.npm_config_reset === 'true';
const env = demoEnv();
const config = loadConfig(env);

const portIsFree = () => new Promise((done) => {
  const probe = createServer().once('error', () => done(false));
  probe.listen(config.port, config.host, () => probe.close(() => done(true)));
});

try {
  // First, so a reset can't empty a demo that is open in another window.
  if (!(await portIsFree())) throw new Error(`The demo is already open at http://${config.host}:${config.port}\n  To start it again or reset it, close it first: press Ctrl+C in its window.`);
  if (!isBuilt()) {
    console.log('Building the website. This happens once.');
    execSync('npm run build', { cwd: fileURLToPath(new URL('../..', import.meta.url)), stdio: 'inherit' });
  }
  try {
    await connectDatabase(config.mongoUri);
  } catch {
    throw new Error('Could not connect to MongoDB. Install MongoDB Community Server, or open Services in Windows and start "MongoDB Server".');
  }
  const filled = await isFilled(config);
  if (reset || !filled) {
    console.log('Adding the demo records.');
    const added = await fillDemo(config);
    console.log(`Added ${added.properties} properties, ${added.owners} owners and ${added.users} accounts.`);
  }
  console.log(`\nDemo accounts${filled && !reset ? ', unless you changed them' : ''}:`);
  for (const { username, password, note } of users) console.log(`  ${username.padEnd(12)} ${password}  (${note})`);
  console.log('');
  await disconnectDatabase();
  Object.assign(process.env, env);
  await import('../server.js');
} catch (error) {
  console.error(`\n  ${error.message}`);
  process.exitCode = 1;
  await disconnectDatabase();
}
