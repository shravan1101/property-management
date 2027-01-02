// Makes property-management.zip to give to someone: npm run zip
// It holds what is saved in git, so settings, records, photos and backups, which
// git never has, can't get in.
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });

// Large or only useful to the person writing the code.
const LEFT_OUT = [':(exclude)*.pdf', ':(exclude).claude', ':(exclude)Share-with-Tailscale.md'];
const ALLOWED = ['server/.env.example', 'server/uploads/.gitkeep'];
const PRIVATE = /(^|\/)\.env|^backups\/|^server\/uploads|\.(jsonl|log|pem|key)$/;

// A second check, in case something private is ever added to git by mistake.
export const privateFiles = (names) => names.filter((name) => PRIVATE.test(name) && !ALLOWED.includes(name));

export function makeZip(output) {
  const names = git('ls-tree', '-r', '-z', '--name-only', 'HEAD').split('\0').filter(Boolean);
  const found = privateFiles(names);
  if (found.length) throw new Error(`These look private, so no zip was made:\n  ${found.join('\n  ')}`);
  git('archive', '--format=zip', '--prefix=property-management/', `--output=${output}`, 'HEAD', '--', '.', ...LEFT_OUT);
  return statSync(output).size;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const output = path.join(ROOT, 'property-management.zip');
    const size = makeZip(output);
    console.log(`Made ${output} (${(size / 1e6).toFixed(1)} MB).\nYour settings, records, photos and backups are not in it.\nYour friend starts with Open-the-Demo.md.`);
    if (git('status', '--porcelain').trim()) console.log('\nSome of your latest changes are not in the zip, because they are not committed to git yet.');
  } catch (error) {
    console.error(`\n  ${error.code === 'ENOENT' ? 'Git was not found on this PC.' : error.message}`);
    process.exitCode = 1;
  }
}
