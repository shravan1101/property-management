import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import express from 'express';
import request from 'supertest';
import { lanAddresses } from '../lib/addresses.js';
import { inlineScriptHashes, website } from '../lib/website.js';
import { errorHandler } from '../middleware/errors.js';

test('serves the built website and sends every page address to it', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'property-website-'));
  try {
    await mkdir(path.join(dir, 'assets'));
    await writeFile(path.join(dir, 'index.html'), '<html><script>let a = 1;</script>Home page</html>');
    await writeFile(path.join(dir, 'assets', 'app-123.js'), 'let b = 2;');
    const app = express().use(website(dir)).use(errorHandler);

    for (const url of ['/', '/properties/PROP-0001', '/owners?q=a']) {
      const page = await request(app).get(url);
      assert.match(page.text, /Home page/, url);
      assert.equal(page.headers['cache-control'], 'no-cache');
    }
    assert.match((await request(app).get('/assets/app-123.js')).headers['cache-control'], /immutable/);
    assert.equal((await request(app).get('/assets/old.js')).status, 404);
    assert.doesNotMatch((await request(app).get('/..%2f..%2fpackage.json')).text, /workspaces/);
    assert.equal(inlineScriptHashes(dir).length, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('shows the Wi-Fi address and skips virtual adapters', () => {
  const at = (address, internal = false) => [{ family: 'IPv4', address, internal }];
  const all = { 'Wi-Fi': at('192.168.1.20'), 'VMware Network Adapter VMnet8': at('192.168.225.1'), Ethernet: at('169.254.1.1'), Loopback: at('127.0.0.1', true) };
  assert.deepEqual(lanAddresses(all), [{ name: 'Wi-Fi', address: '192.168.1.20' }]);
  assert.equal(lanAddresses({ 'Local Area Connection* 2': at('192.168.137.1') }).length, 1);
});
