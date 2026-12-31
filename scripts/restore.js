// Replaces everything in the app with a backup: npm run restore
// From another folder: npm run restore -- "E:\Property backups"
import net from 'node:net';
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../server/config/db.js';
import { loadConfig } from '../server/config/env.js';
import { createPrompt } from '../server/lib/ask.js';
import { createBackup, listBackups, restoreBackup } from '../server/lib/backup.js';

const { ask, close } = createPrompt();

const isRunning = (port) =>
  new Promise((resolve) => {
    const socket = net.connect(port, '127.0.0.1');
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => resolve(false));
  });

try {
  const config = loadConfig();
  const source = path.resolve(process.argv[2] ?? config.backupDir);
  if (await isRunning(config.port)) throw new Error('The app is running. Stop it first (Ctrl+C in its window), then try again.');
  const backups = await listBackups(source);
  if (!backups.length) throw new Error(`No backups were found in ${source}.`);

  console.log(`Backups in ${source}, newest first:\n`);
  backups.forEach((b, i) => console.log(`  ${i + 1}. ${path.basename(b.folder)}: ${b.counts.properties} properties, ${b.counts.owners} owners, ${b.counts.users} users, ${b.files.count} files`));
  const chosen = backups[Number(await ask('\nNumber to restore: ')) - 1];
  if (!chosen) throw new Error('That number is not in the list.');

  console.log('\nThis replaces ALL current properties, owners, users, photos and videos.');
  if ((await ask('Type RESTORE to continue: ')).trim() !== 'RESTORE') throw new Error('Cancelled.');

  await connectDatabase(config.mongoUri);
  const safety = await createBackup(config, config.backupDir, '_before-restore');
  console.log(`\nYour current data was saved first, in\n  ${safety.folder}`);
  try {
    const { counts, files } = await restoreBackup(config, chosen.folder);
    console.log(`\nRestored ${counts.properties} properties, ${counts.owners} owners, ${counts.users} users and ${files.count} files.\nStart the app and log in with a username and password from that backup.`);
  } catch (error) {
    throw new Error(`The restore did not finish: ${error.message}\n  Run it again and choose ${path.basename(safety.folder)} to get your data back.`, { cause: error });
  }
} catch (error) {
  console.error(`\n  ${error.message}`);
  process.exitCode = 1;
} finally {
  close();
  await disconnectDatabase();
}
