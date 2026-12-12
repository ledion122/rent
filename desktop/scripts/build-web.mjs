// Builds the website from ../client into ./dist for the desktop app.
// The app uses hash routing because it is served from app://rrugo, not from a web server.
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const client = path.resolve(here, '..', '..', 'client');
const out = path.resolve(here, '..', 'dist');
const env = { ...process.env, VITE_ROUTER: 'hash' };

execSync('npx tsc', { cwd: client, stdio: 'inherit', env });
execSync(`npx vite build --outDir "${out}" --emptyOutDir`, { cwd: client, stdio: 'inherit', env });
console.log(`Desktop web build ready in ${out}`);
