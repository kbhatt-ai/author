import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from '../server.js';
import { SubscriberStore } from '../lib/subscribers.js';

const validSubscription = {
  name: 'प्रिया पाठक',
  email: 'reader@example.com',
  country: 'india',
  interests: ['stories'],
  consent: true,
};

test('server serves the site and accepts subscriptions', async (context) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'author-server-'));
  const filePath = path.join(directory, 'subscribers.json');
  const server = createServer({ store: new SubscriberStore(filePath) });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  context.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const page = await fetch(`${baseUrl}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /गजेन्द्र भट्ट/);

  const response = await fetch(`${baseUrl}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(validSubscription),
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, created: true });

  const records = JSON.parse(await readFile(filePath, 'utf8'));
  assert.equal(records.length, 1);
  assert.equal(records[0].email, 'reader@example.com');
});

test('server rejects invalid subscriptions', async (context) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'author-server-'));
  const server = createServer({
    store: new SubscriberStore(path.join(directory, 'subscribers.json')),
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  context.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });

  const { port } = server.address();
  const response = await fetch(`http://127.0.0.1:${port}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...validSubscription, consent: false }),
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, 'कृपया फॉर्म की जानकारी जाँचें।');
  assert.ok(body.fields.consent);
});
