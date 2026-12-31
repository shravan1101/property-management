// Settings come from server/.env. Anything wrong stops the server at startup.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '[::1]'];

export function loadConfig(env = process.env) {
  const problems = [];

  const jwtSecret = env.JWT_SECRET ?? '';
  if (jwtSecret.length < 32) problems.push('JWT_SECRET must be at least 32 characters of random text.');

  const mongoUri = env.MONGODB_URI || 'mongodb://127.0.0.1:27017/property_management';
  let mongoHost;
  try {
    mongoHost = new URL(mongoUri).hostname;
  } catch {
    mongoHost = null;
  }
  if (!LOCAL_HOSTS.includes(mongoHost)) problems.push('MONGODB_URI must point at MongoDB on this PC (127.0.0.1).');

  const port = Number(env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) problems.push('PORT must be a number from 1 to 65535.');

  const sessionHours = Number(env.SESSION_HOURS || 12);
  if (!(sessionHours > 0)) problems.push('SESSION_HOURS must be a number above 0.');

  if (problems.length) {
    throw new Error(`Check server/.env:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  }

  return {
    host: env.HOST || '0.0.0.0',
    port,
    mongoUri,
    jwtSecret,
    sessionHours,
    uploadDir: path.resolve(serverDir, env.UPLOAD_DIR || 'uploads'),
    backupDir: path.resolve(serverDir, env.BACKUP_DIR || '../backups'),
  };
}
