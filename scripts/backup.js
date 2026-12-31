// Saves all records, photos and videos: npm run backup
// To save somewhere else, such as an external drive: npm run backup -- "E:\Property backups"
import path from 'node:path';
import { connectDatabase, disconnectDatabase } from '../server/config/db.js';
import { loadConfig } from '../server/config/env.js';
import { createBackup } from '../server/lib/backup.js';

try {
  const config = loadConfig();
  await connectDatabase(config.mongoUri);
  console.log('Backing up. Large videos can take a while.');
  const { folder, counts, files, missing } = await createBackup(config, path.resolve(process.argv[2] ?? config.backupDir));
  console.log(`\nSaved ${counts.properties} properties, ${counts.owners} owners, ${counts.users} users and ${files.count} files (${(files.bytes / 1e6).toFixed(1)} MB) to\n  ${folder}`);
  if (missing.length) console.log(`\nThese files are in the records but no longer on the disk:\n  ${missing.join('\n  ')}`);
  console.log('\nKeep a copy on an external drive too, in case this PC fails.');
} catch (error) {
  console.error(`\nNo backup was made.\n  ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
