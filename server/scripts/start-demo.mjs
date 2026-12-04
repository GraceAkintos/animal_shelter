/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/scripts/start-demo.mjs
 * Restores disposable hosted demo data before starting the production website.
 */
import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const server = fileURLToPath(new URL('../', import.meta.url));
const directory = path.resolve(process.env.ANIMAL_DEMO_DIR || path.join(tmpdir(), 'animal-shelter-demo'));
const database = path.join(directory, 'demo.db');
const uploads = path.join(directory, 'uploads');

// Only this dedicated demo directory is reset; the normal local dev.db is preserved.
process.env.DATABASE_URL = pathToFileURL(database).href;
process.env.ANIMAL_UPLOAD_DIR = uploads;
process.env.NODE_ENV = 'production';
if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET is required for the hosted demo.');

await mkdir(directory, { recursive: true });
await writeFile(database, '', { flag: 'a' });

function run(args) {
  const result = spawnSync(process.execPath, args, {
    cwd: server, env: process.env, stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}

run([path.join(server, 'node_modules/prisma/build/index.js'), 'migrate', 'deploy']);
run([path.join(server, 'prisma/seed.js')]);
await rm(uploads, { recursive: true, force: true });
await mkdir(uploads, { recursive: true });
console.log('Hosted demo restored: 12 animals, 7 users, and upcoming volunteer opportunities.');
await import('../src/index.js');
