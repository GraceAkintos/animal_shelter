/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/tests/helpers.js
 * Starts an isolated API server with a temporary SQLite database and uploads.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

export const serverDir = fileURLToPath(new URL('../', import.meta.url));
export const projectDir = path.dirname(serverDir);

async function command(args, env) {
  const child = spawn(process.execPath, args, {
    cwd: serverDir, env, stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000,
  });
  let output = '';
  child.stdout.on('data', (data) => { output += data; });
  child.stderr.on('data', (data) => { output += data; });
  const [code, signal] = await once(child, 'close');
  assert.equal(code, 0, args.join(' ') + ' failed (' + signal + '):\n' + output);
}

async function freePort() {
  const socket = net.createServer();
  const listening = once(socket, 'listening');
  socket.listen(0, '127.0.0.1');
  await listening;
  const port = socket.address().port;
  await new Promise((resolve, reject) => socket.close((err) => err ? reject(err) : resolve()));
  return port;
}

// Each client has its own cookie, like separate users in different browsers.
function makeClient(baseUrl) {
  let cookie = '';
  return async (method, endpoint, body) => {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    const multipart = body instanceof FormData;
    if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json';
    const response = await fetch(baseUrl + '/api' + endpoint, {
      method,
      headers,
      body: body === undefined ? undefined : multipart ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    const session = response.headers.getSetCookie().find((value) => value.startsWith('shelter.sid='));
    if (session) cookie = session.split(';')[0];
    return { status: response.status, data: await response.json() };
  };
}

export async function expectResponse(client, method, endpoint, status, body) {
  const response = await client(method, endpoint, body);
  assert.equal(response.status, status, method + ' ' + endpoint + ': ' + JSON.stringify(response.data));
  return response.data;
}

export async function startHarness() {
  const directory = await mkdtemp(path.join(tmpdir(), 'animal-shelter-tests-'));
  const databaseUrl = 'file:' + path.join(directory, 'test.db').replaceAll('\\', '/');
  const env = {
    ...process.env,
    DATABASE_URL: databaseUrl,
    ANIMAL_UPLOAD_DIR: path.join(directory, 'uploads'),
    SESSION_SECRET: randomBytes(32).toString('hex'),
    NODE_ENV: 'test',
    TZ: 'UTC',
  };
  let server;
  let prisma;
  let log = '';
  async function stop() {
    if (server && server.exitCode === null && server.signalCode === null) {
      const closed = once(server, 'close');
      server.kill('SIGTERM');
      await Promise.race([closed, delay(3_000, undefined, { ref: false })]);
      if (server.exitCode === null && server.signalCode === null) server.kill('SIGKILL');
      await closed;
    }
    if (prisma) await prisma.$disconnect();
    await rm(directory, { recursive: true, force: true });
  }

  try {
    // DATABASE_URL is explicitly set for every child; server/.env cannot replace it.
    // SQLite migrate deploy expects the target database file to exist.
    await writeFile(path.join(directory, 'test.db'), '');
    await command(['node_modules/prisma/build/index.js', 'migrate', 'deploy'], env);
    await command(['prisma/seed.js'], env);
    const port = await freePort();
    const baseUrl = 'http://127.0.0.1:' + port;
    server = spawn(process.execPath, ['src/index.js'], {
      cwd: serverDir, env: { ...env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    server.stdout.on('data', (data) => { log = (log + data).slice(-12_000); });
    server.stderr.on('data', (data) => { log = (log + data).slice(-12_000); });
    let ready = false;
    for (let attempt = 0; attempt < 200; attempt++) {
      if (server.exitCode !== null) throw new Error('Test server stopped:\n' + log);
      try {
        const response = await fetch(baseUrl + '/api/health', { signal: AbortSignal.timeout(300) });
        await response.text();
        if (response.ok) { ready = true; break; }
      } catch { /* The server may still be starting. */ }
      await delay(50);
    }
    assert.ok(ready, 'Test server did not become ready:\n' + log);
    prisma = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    return { baseUrl, prisma, client: () => makeClient(baseUrl), stop };
  } catch (err) {
    await stop();
    throw err;
  }
}
