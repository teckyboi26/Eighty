import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './server.js';

async function withServer(fn) {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('serves index.html at root with Eighty branding', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Eighty — Your 80% battery buddy/);
    assert.match(html, /tingteckyang@gmail\.com/);
    assert.match(html, /coin-model/);
  });
});

test('serves cleanUrl /partner route with Eighty Partner branding', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/partner`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.match(html, /Eighty Partner/);
    assert.match(html, /EG-KOPI-XXXX-XXXX/);
  });
});

test('redirects legacy /wattpet and /wattpet.html to /', async () => {
  await withServer(async (baseUrl) => {
    for (const legacy of ['/wattpet', '/wattpet.html']) {
      const res = await fetch(`${baseUrl}${legacy}`, { redirect: 'manual' });
      assert.equal(res.status, 301);
      assert.equal(res.headers.get('location'), '/');
    }
  });
});

test('serves manifest.webmanifest with manifest content type', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/manifest.webmanifest`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /application\/manifest\+json/);
    const json = await res.json();
    assert.equal(json.short_name, 'Eighty');
  });
});

test('serves /sw.js with updated eighty cache version and headers', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/sw.js`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
    assert.equal(res.headers.get('service-worker-allowed'), '/');
    const js = await res.text();
    assert.match(js, /eighty-v\d+/);
  });
});

test('blocks internal server, test, and package files', async () => {
  await withServer(async (baseUrl) => {
    for (const blocked of ['/server.js', '/server.test.js', '/core.test.js', '/package.json', '/metadata.json']) {
      const res = await fetch(`${baseUrl}${blocked}`);
      assert.equal(res.status, 404, `Expected 404 for ${blocked}`);
    }
  });
});
